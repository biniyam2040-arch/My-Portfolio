import { chunkPages } from "./chunk-text";
import { extractDocument } from "./document-extraction.server";
import { embedTexts } from "./embedding.server";
import { detectLanguageWithGemini } from "./gemini.server";

export async function processDocument(file, options = {}) {
  const extract = options.extract ?? extractDocument;
  const detect = options.detect ?? detectLanguageWithGemini;
  const embed = options.embed ?? embedTexts;
  const onStatus = options.onStatus ?? (() => {});
  const requestedLanguage = options.language ?? "auto";

  await onStatus("extracting");
  const extracted = await extract(file);

  await onStatus("chunking");
  const detection = requestedLanguage === "auto"
    ? await detect(extracted.text, "document")
    : { language: requestedLanguage };
  const chunks = chunkPages(extracted.pages);
  if (chunks.length === 0) throw new Error("The document did not produce any indexable chunks.");

  await onStatus("embedding");
  const vectors = await embed(chunks.map((chunk) => chunk.content));
  if (vectors.length !== chunks.length) throw new Error("Every chunk must have an embedding before indexing.");

  const records = chunks.map((chunk, index) => ({
    chunk_index: chunk.chunkIndex,
    content: chunk.content,
    page_start: chunk.pageStart,
    page_end: chunk.pageEnd,
    source_location: chunk.sourceLocation,
    embedding: vectors[index],
    language: detection.language,
  }));

  return { extracted, language: detection.language, chunks: records };
}
