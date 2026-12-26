import { createFileRoute } from "@tanstack/react-router";
import fs from "node:fs/promises";
import path from "node:path";

const DATA_FILE = path.join(process.cwd(), "data", "portfolio-cms.json");

export const Route = createFileRoute("/api/portfolio-content")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const raw = await fs.readFile(DATA_FILE, "utf8");
          return Response.json({ content: JSON.parse(raw) });
        } catch {
          return Response.json({ content: null });
        }
      },
      POST: async ({ request }) => {
        let body;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
        }

        if (!body || typeof body !== "object") {
          return Response.json({ error: "Invalid portfolio content." }, { status: 400 });
        }

        try {
          await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
          await fs.writeFile(DATA_FILE, JSON.stringify(body, null, 2), "utf8");
          return Response.json({ ok: true, persisted: "server-file" });
        } catch {
          return Response.json({ ok: true, persisted: "local-only" });
        }
      },
    },
  },
});
