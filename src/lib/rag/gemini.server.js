import { streamChatCompletion } from "@lovable.dev/ai-gateway";

export const GEMINI_MODEL = "google/gemini-3.8-flash";
export const LANGUAGE_CODES = ["en", "am", "om", "ar", "mixed"];

export async function collectGeminiText(messages, options = {}) {
  const stream = await streamChatCompletion({
    model: GEMINI_MODEL,
    messages,
    temperature: options.temperature ?? 0.1,
    max_tokens: options.maxTokens ?? 2048,
    ...(options.json ? { response_format: { type: "json_object" } } : {}),
  });

  let text = "";
  for await (const event of stream) {
    for (const choice of event.choices ?? []) {
      const delta = choice.delta?.content;
      if (typeof delta === "string") text += delta;
    }
  }
  return text.trim();
}

export async function detectLanguageWithGemini(text, mode = "document") {
  const sample = String(text ?? "").trim().slice(0, mode === "query" ? 2000 : 5000);
  if (!sample) return mode === "query" ? "en" : "mixed";

  const task = mode === "query"
    ? "Classify the visitor question and provide an English search reformulation that preserves its meaning."
    : "Classify the dominant language of the extracted document text. Use mixed when several languages have substantial presence.";

  const answer = await collectGeminiText([
    {
      role: "system",
      content: `${task} Return only JSON. Distinguish Afaan Oromo from English by vocabulary and grammar, never by Latin script alone. Schema: {"language":"en|am|om|ar|mixed","englishQuery":"faithful English translation or reformulation; empty for document mode"}.`,
    },
    { role: "user", content: `Return JSON for this text:\n\n${sample}` },
  ], { json: true, maxTokens: 600 });

  try {
    const parsed = JSON.parse(answer.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    const language = LANGUAGE_CODES.includes(parsed.language) ? parsed.language : "en";
    return {
      language: language === "mixed" && mode === "query" ? "en" : language,
      englishQuery: typeof parsed.englishQuery === "string" ? parsed.englishQuery.slice(0, 2000) : "",
    };
  } catch {
    return { language: "en", englishQuery: mode === "query" ? sample : "" };
  }
}
