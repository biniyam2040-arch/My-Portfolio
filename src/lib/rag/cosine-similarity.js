export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    throw new Error("Vectors must be non-empty arrays with matching dimensions.");
  }

  let dot = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let index = 0; index < a.length; index += 1) {
    const left = Number(a[index]);
    const right = Number(b[index]);
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      throw new Error("Vectors may contain only finite numbers.");
    }
    dot += left * right;
    magnitudeA += left * left;
    magnitudeB += right * right;
  }

  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dot / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

export function mergeRetrievalRankings(rankings, limit = 8) {
  const merged = new Map();

  for (const ranking of rankings) {
    ranking.forEach((item, rank) => {
      const current = merged.get(item.id) ?? { ...item, retrievalScore: 0, similarity: item.similarity ?? 0 };
      current.retrievalScore += 1 / (rank + 8);
      current.similarity = Math.max(current.similarity, item.similarity ?? 0);
      merged.set(item.id, current);
    });
  }

  return [...merged.values()]
    .sort((a, b) => b.retrievalScore - a.retrievalScore || b.similarity - a.similarity)
    .slice(0, limit);
}
