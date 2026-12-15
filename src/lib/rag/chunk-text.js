const DEFAULT_MAX_CHARS = 1200;
const DEFAULT_OVERLAP = 160;

function normalizeText(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v]+/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitLongParagraph(paragraph, maxChars) {
  if (paragraph.length <= maxChars) return [paragraph];
  const sentences = paragraph.match(/[^.!?።։]+[.!?።։]+(?:\s+|$)|[^.!?።։]+$/g) ?? [paragraph];
  const pieces = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) pieces.push(current.trim());
      current = "";
      for (let offset = 0; offset < sentence.length; offset += maxChars) {
        pieces.push(sentence.slice(offset, offset + maxChars).trim());
      }
    } else if ((current + sentence).length > maxChars && current) {
      pieces.push(current.trim());
      current = sentence;
    } else {
      current += sentence;
    }
  }

  if (current.trim()) pieces.push(current.trim());
  return pieces.filter(Boolean);
}

export function chunkPages(pages, options = {}) {
  const maxChars = options.maxChars ?? DEFAULT_MAX_CHARS;
  const overlap = options.overlap ?? DEFAULT_OVERLAP;
  if (!Number.isInteger(maxChars) || maxChars < 200) throw new Error("Chunk size must be at least 200 characters.");
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= maxChars / 2) throw new Error("Chunk overlap is invalid.");

  const chunks = [];
  const safePages = Array.isArray(pages) && pages.length > 0 ? pages : [{ page: null, text: "" }];

  for (const entry of safePages) {
    const page = Number.isInteger(entry.page) ? entry.page : null;
    const sourceLocation = typeof entry.location === "string" ? entry.location : null;
    const paragraphs = normalizeText(entry.text).split(/\n\n+/).filter(Boolean);
    const pieces = paragraphs.flatMap((paragraph) => splitLongParagraph(paragraph, maxChars));
    let current = "";

    const commit = () => {
      const content = current.trim();
      if (content.length >= 20) {
        chunks.push({ content, pageStart: page, pageEnd: page, sourceLocation, chunkIndex: chunks.length });
      }
    };

    for (const piece of pieces) {
      if (!current) {
        current = piece;
      } else if (`${current}\n\n${piece}`.length <= maxChars) {
        current += `\n\n${piece}`;
      } else {
        commit();
        const tail = overlap > 0 ? current.slice(-overlap).replace(/^\S*\s/, "") : "";
        current = tail ? `${tail}\n\n${piece}`.slice(-maxChars) : piece;
      }
    }
    commit();
  }

  return chunks;
}

export function chunkText(text, options = {}) {
  return chunkPages([{ page: options.page ?? null, text }], options);
}
