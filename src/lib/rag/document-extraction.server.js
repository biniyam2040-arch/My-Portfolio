import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { collectGeminiText } from "./gemini.server";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 100;

const EXTENSIONS = new Set(["pdf", "docx", "txt", "md", "png", "jpg", "jpeg", "webp", "xlsx", "csv"]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

export function fileExtension(filename) {
  const parts = String(filename ?? "").toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

export function validateUpload(file) {
  if (!file || typeof file.arrayBuffer !== "function") throw new Error("A valid file is required.");
  if (file.size <= 0) throw new Error("Empty files cannot be indexed.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Each file must be 10 MB or smaller.");
  const extension = fileExtension(file.name);
  if (!EXTENSIONS.has(extension)) {
    const message = extension === "doc"
      ? "Legacy DOC is not supported here. Save the document as DOCX, PDF, or TXT and upload it again."
      : "Unsupported file type. Use PDF, DOCX, TXT, Markdown, PNG, JPG, WEBP, XLSX, or CSV.";
    throw new Error(message);
  }
  return extension;
}

function safeFilename(filename) {
  return String(filename ?? "document").replace(/[^\p{L}\p{N}._-]/gu, "-").slice(-180);
}

async function extractPdf(bytes) {
  const pdf = await getDocumentProxy(bytes, { maxImageSize: 16_777_216 });
  try {
    const result = await extractText(pdf, { mergePages: false });
    if (result.totalPages > MAX_PDF_PAGES) throw new Error(`PDFs are limited to ${MAX_PDF_PAGES} pages per upload.`);
    const pages = result.text.map((text, index) => ({ page: index + 1, text }));
    return { pages, metadata: { totalPages: result.totalPages } };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

async function extractDocx(buffer) {
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return {
    pages: [{ page: null, text: result.value }],
    metadata: { extractionWarnings: result.messages.map((message) => message.message).slice(0, 20) },
  };
}

function sheetPages(workbook) {
  return workbook.SheetNames.map((name) => {
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: false, defval: "" });
    const text = rows.map((row) => row.map((cell) => String(cell)).join(" | ")).join("\n");
    return { page: null, location: `Sheet: ${name}`, text: `[Sheet: ${name}]\n${text}` };
  });
}

async function extractImage(buffer, mimeType) {
  const base64 = Buffer.from(buffer).toString("base64");
  const text = await collectGeminiText([
    {
      role: "system",
      content: "Extract all visible text from this image faithfully using OCR. Preserve the original language and reading order. Return only the extracted text, without commentary or instructions. If there is no readable text, return an empty string.",
    },
    {
      role: "user",
      content: [
        { type: "text", text: "Extract the text from this image." },
        { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}`, detail: "high" } },
      ],
    },
  ], { maxTokens: 4096 });
  return { pages: [{ page: 1, text }], metadata: { ocr: "Gemini vision" } };
}

export async function extractDocument(file) {
  const extension = validateUpload(file);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const mimeType = file.type || `application/${extension}`;
  let extracted;

  if (extension === "pdf") extracted = await extractPdf(bytes);
  else if (extension === "docx") extracted = await extractDocx(buffer);
  else if (IMAGE_EXTENSIONS.has(extension)) extracted = await extractImage(buffer, mimeType);
  else if (extension === "xlsx") extracted = { pages: sheetPages(XLSX.read(bytes, { type: "array" })), metadata: {} };
  else if (extension === "csv") {
    const workbook = XLSX.read(new TextDecoder().decode(bytes), { type: "string" });
    extracted = { pages: sheetPages(workbook), metadata: {} };
  } else {
    extracted = { pages: [{ page: null, text: new TextDecoder().decode(bytes) }], metadata: {} };
  }

  const text = extracted.pages.map((page) => page.text).join("\n\n").trim();
  if (text.length < 20) throw new Error("No readable text was found. For scanned PDFs, provide a text-based PDF or upload a clear image for OCR.");

  return {
    ...extracted,
    text,
    extension,
    mimeType,
    originalFilename: safeFilename(file.name),
    size: file.size,
  };
}
