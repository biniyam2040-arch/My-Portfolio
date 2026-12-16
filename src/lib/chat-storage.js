export const CHAT_STORAGE_KEY = "milichat-threads-v1";

export function createThread(id, title = "New conversation") {
  const now = new Date().toISOString();
  return { id: id || crypto.randomUUID(), title, updatedAt: now, messages: [] };
}

export function readThreads() {
  try {
    const value = JSON.parse(window.localStorage.getItem(CHAT_STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((thread) => thread && typeof thread.id === "string" && Array.isArray(thread.messages));
  } catch {
    return [];
  }
}

export function writeThreads(threads) {
  window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(threads.slice(0, 40)));
}

export function latestThreadId() {
  const threads = readThreads().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return threads[0]?.id || null;
}

export function messageText(message) {
  return (message.parts || []).filter((part) => part.type === "text").map((part) => part.text).join("");
}

export function titleFromMessage(content) {
  const clean = String(content).trim().replace(/\s+/g, " ");
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
}
