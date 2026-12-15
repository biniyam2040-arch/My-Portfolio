import { describe, expect, it } from "vitest";
import { processDocument } from "@/lib/rag/process-document.server";

describe("document indexing status", () => {
  it("creates embeddings for every chunk before returning records for indexing", async () => {
    const statuses = [];
    const result = await processDocument({ name: "profile.txt" }, {
      language: "en",
      onStatus: (status) => statuses.push(status),
      extract: async () => ({
        text: "Million Wariso is a full-stack developer who builds purposeful digital products.",
        pages: [{ page: 3, text: "Million Wariso is a full-stack developer who builds purposeful digital products." }],
        originalFilename: "profile.txt",
      }),
      embed: async (texts) => texts.map(() => [0.1, 0.2]),
    });

    expect(statuses).toEqual(["extracting", "chunking", "embedding"]);
    expect(statuses).not.toContain("indexed");
    expect(result.language).toBe("en");
    expect(result.chunks[0]).toMatchObject({ page_start: 3, embedding: [0.1, 0.2], language: "en" });
  });
});
