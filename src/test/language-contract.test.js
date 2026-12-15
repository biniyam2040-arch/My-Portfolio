import { describe, expect, it } from "vitest";
import { buildGroundedContext, retrieveAcrossLanguages } from "@/lib/rag/retrieval";

describe("MiliChat grounding contract", () => {
  it("uses multilingual rankings and labels the exact source and page", () => {
    const chunks = [
      { id: "profile", original_filename: "profile.md", content: "Million is a developer.", page_start: 2, source_location: null, embedding: [1, 0] },
      { id: "other", original_filename: "other.md", content: "Unrelated content.", page_start: null, source_location: "Sheet: Projects", embedding: [0, 1] },
    ];
    const result = retrieveAcrossLanguages(chunks, [[1, 0], [0.9, 0.1]], 1);
    expect(result[0].id).toBe("profile");
    const context = buildGroundedContext(result);
    expect(context).toContain("[SOURCE 1: profile.md, page 2]");
    expect(context).not.toContain("Unrelated content");
  });
});
