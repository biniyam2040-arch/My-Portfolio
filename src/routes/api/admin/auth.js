import { createFileRoute } from "@tanstack/react-router";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const AUTH_FILE = path.join(process.cwd(), "data", "admin-auth.json");
const COOKIE_NAME = "bini_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password, salt, expectedHex) {
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signToken(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !secret || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(request) {
  const header = request.headers.get("cookie") || "";
  const map = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return map;
}

function sessionCookieHeader(token, maxAgeSeconds) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

async function readAuthRecord() {
  try {
    const raw = await fs.readFile(AUTH_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && parsed.email && parsed.salt && parsed.hash && parsed.sessionSecret) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeAuthRecord(record) {
  await fs.mkdir(path.dirname(AUTH_FILE), { recursive: true });
  await fs.writeFile(AUTH_FILE, JSON.stringify(record, null, 2), "utf8");
}

export const Route = createFileRoute("/api/admin/auth")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const record = await readAuthRecord();
        if (!record) {
          return Response.json({ hasAdmin: false, authenticated: false, email: null });
        }
        const cookies = parseCookies(request);
        const session = verifyToken(cookies[COOKIE_NAME], record.sessionSecret);
        if (!session || session.email !== record.email) {
          return Response.json({ hasAdmin: true, authenticated: false, email: null });
        }
        return Response.json({ hasAdmin: true, authenticated: true, email: record.email });
      },

      POST: async ({ request }) => {
        let body;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON request." }, { status: 400 });
        }

        const action = body?.action;

        if (action === "logout") {
          return Response.json(
            { ok: true, authenticated: false },
            { headers: { "Set-Cookie": sessionCookieHeader("", 0) } },
          );
        }

        const record = await readAuthRecord();

        if (action === "setup") {
          if (record) {
            return Response.json(
              { error: "An admin account already exists. Only the first admin can create an account." },
              { status: 403 },
            );
          }
          const email = String(body?.email || "").trim().toLowerCase();
          const password = String(body?.password || "");
          if (!email.includes("@") || password.length < 6) {
            return Response.json(
              { error: "Please enter a valid email and a password of at least 6 characters." },
              { status: 400 },
            );
          }
          const salt = crypto.randomBytes(16).toString("hex");
          const sessionSecret = crypto.randomBytes(32).toString("hex");
          const newRecord = {
            email,
            salt,
            hash: hashPassword(password, salt),
            sessionSecret,
            createdAt: new Date().toISOString(),
          };
          try {
            await writeAuthRecord(newRecord);
          } catch {
            return Response.json({ ok: true, fallback: true, email });
          }
          const token = signToken({ email, exp: Date.now() + SESSION_TTL_MS }, sessionSecret);
          return Response.json(
            { ok: true, hasAdmin: true, authenticated: true, email },
            { headers: { "Set-Cookie": sessionCookieHeader(token, Math.floor(SESSION_TTL_MS / 1000)) } },
          );
        }

        if (action === "login") {
          if (!record) {
            return Response.json({ error: "No admin account has been created yet." }, { status: 404 });
          }
          const email = String(body?.email || "").trim().toLowerCase();
          const password = String(body?.password || "");
          if (email !== record.email || !verifyPassword(password, record.salt, record.hash)) {
            return Response.json({ error: "Invalid email or password." }, { status: 401 });
          }
          const token = signToken({ email: record.email, exp: Date.now() + SESSION_TTL_MS }, record.sessionSecret);
          return Response.json(
            { ok: true, hasAdmin: true, authenticated: true, email: record.email },
            { headers: { "Set-Cookie": sessionCookieHeader(token, Math.floor(SESSION_TTL_MS / 1000)) } },
          );
        }

        if (action === "change-password") {
          if (!record) {
            return Response.json({ error: "No admin account configured." }, { status: 404 });
          }
          const cookies = parseCookies(request);
          const session = verifyToken(cookies[COOKIE_NAME], record.sessionSecret);
          if (!session || session.email !== record.email) {
            return Response.json({ error: "Unauthorized." }, { status: 401 });
          }
          const currentPassword = String(body?.currentPassword || "");
          const newPassword = String(body?.newPassword || "");
          if (!verifyPassword(currentPassword, record.salt, record.hash)) {
            return Response.json({ error: "Current password is incorrect." }, { status: 400 });
          }
          if (newPassword.length < 6) {
            return Response.json({ error: "New password must be at least 6 characters." }, { status: 400 });
          }
          const salt = crypto.randomBytes(16).toString("hex");
          const updated = { ...record, salt, hash: hashPassword(newPassword, salt) };
          await writeAuthRecord(updated);
          return Response.json({ ok: true });
        }

        return Response.json({ error: "Unsupported action." }, { status: 400 });
      },
    },
  },
});
