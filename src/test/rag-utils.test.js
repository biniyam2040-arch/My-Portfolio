import { describe, expect, it } from "vitest";
import { chunkPages, chunkText } from "@/lib/rag/chunk-text";
import { cosineSimilarity, mergeRetrievalRankings } from "@/lib/rag/cosine-similarity";

describe("RAG utilities", () => {
  it("preserves page references when chunking extracted documents", () => {
    const chunks = chunkPages([
      { page: 2, text: "Million studies Information Systems at Haramaya University." },
      { page: 5, text: "Evangadi Tech course completion was November 21, 2026." },
    ]);
    expect(chunks.map((chunk) => chunk.pageStart)).toEqual([2, 5]);
  });

  it("keeps chunks bounded and indexes them in reading order", () => {
    const chunks = chunkText("A purposeful paragraph. ".repeat(120), { maxChars: 300, overlap: 40 });
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((chunk) => chunk.content.length <= 300)).toBe(true);
    expect(chunks.map((chunk) => chunk.chunkIndex)).toEqual(chunks.map((_, index) => index));
  });

  it("calculates real cosine similarity and rejects incompatible vectors", () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(() => cosineSimilarity([1], [1, 0])).toThrow("matching dimensions");
  });

  it("merges original-language and translated-query rankings without duplicates", () => {
    const result = mergeRetrievalRankings([
      [{ id: "english", similarity: 0.6 }, { id: "shared", similarity: 0.5 }],
      [{ id: "shared", similarity: 0.8 }, { id: "amharic", similarity: 0.7 }],
    ]);
    expect(result).toHaveLength(3);
    expect(result[0].id).toBe("shared");
    expect(result[0].similarity).toBe(0.8);
  });
});
