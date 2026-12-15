import { generateEmbeddings } from "@lovable.dev/ai-gateway";

export const EMBEDDING_MODEL = "google/gemini-embedding-2";
export const EMBEDDING_DIMENSIONS = 3072;

function validateVector(vector) {
  if (!Array.isArray(vector) || vector.length !== EMBEDDING_DIMENSIONS || vector.some((value) => !Number.isFinite(value))) {
    throw new Error(`Embedding model returned an invalid vector; expected ${EMBEDDING_DIMENSIONS} finite values.`);
  }
  return vector;
}

export async function embedTexts(texts) {
  const clean = texts.map((text) => String(text ?? "").trim());
  if (clean.some((text) => !text)) throw new Error("Cannot embed empty text.");
  const vectors = [];

  for (let offset = 0; offset < clean.length; offset += 16) {
    const batch = clean.slice(offset, offset + 16);
    const response = await generateEmbeddings({ model: EMBEDDING_MODEL, input: batch });
    const ordered = [...response.data].sort((a, b) => a.index - b.index);
    if (ordered.length !== batch.length) throw new Error("Embedding response count did not match the input count.");
    vectors.push(...ordered.map((item) => validateVector(item.embedding)));
  }

  return vectors;
}

export async function embedQuery(text) {
  const [vector] = await embedTexts([text]);
  return vector;
}
