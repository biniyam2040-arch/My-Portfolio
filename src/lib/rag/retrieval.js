import { cosineSimilarity, mergeRetrievalRankings } from "./cosine-similarity";

function parseVector(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error("Stored embedding is not valid JSON.");
    }
  }
  throw new Error("Stored embedding has an unsupported format.");
}

export function rankChunks(chunks, queryVector, limit = 12) {
  return chunks
    .map((chunk) => ({
      ...chunk,
      similarity: cosineSimilarity(parseVector(chunk.embedding), queryVector),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

export function retrieveAcrossLanguages(chunks, vectors, limit = 8) {
  const rankings = vectors.filter(Boolean).map((vector) => rankChunks(chunks, vector, 12));
  return mergeRetrievalRankings(rankings, limit);
}

export function buildGroundedContext(sources) {
  return sources.map((source, index) => {
    const page = source.page_start ? `, page ${source.page_start}` : "";
    const location = source.source_location ? `, ${source.source_location}` : "";
    return `[SOURCE ${index + 1}: ${source.original_filename}${page}${location}]\n${source.content}`;
  }).join("\n\n---\n\n");
}
