import { describe, expect, it } from "vitest";
import { chatRequestSchema, contactRequestSchema } from "@/lib/validation";

describe("public input limits", () => {
  it("bounds visitor questions to 2,000 characters and history to 12 messages", () => {
    expect(chatRequestSchema.safeParse({ question: "a".repeat(2001), history: [] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ question: "Who is Million?", history: Array(13).fill({ role: "user", content: "Hi" }) }).success).toBe(false);
  });

  it("accepts a complete contact message and rejects an invalid email", () => {
    const valid = { name: "Abebe Kebede", email: "visitor@example.com", subject: "Project inquiry", message: "I would like to discuss a project.", language: "en", website: "" };
    expect(contactRequestSchema.safeParse(valid).success).toBe(true);
    expect(contactRequestSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
});
