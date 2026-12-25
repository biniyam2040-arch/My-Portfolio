import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Copy, Plus, Send, Trash2 } from "lucide-react";
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputProvider, PromptInputSubmit, PromptInputTextarea, usePromptInputController } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { useLanguage } from "@/i18n/LanguageContext";
import { createThread, messageText, readThreads, titleFromMessage, writeThreads } from "@/lib/chat-storage";

function makeMessage(role, text = "", sources = []) {
  return { id: crypto.randomUUID(), role, parts: [{ type: "text", text }], sources };
}

async function readStream(response, handlers) {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "generation_failed");
  }
  if (!response.body) throw new Error("generation_failed");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const packets = buffer.split("\n\n");
    buffer = packets.pop() || "";
    for (const packet of packets) {
      const line = packet.split("\n").find((item) => item.startsWith("data: "));
      if (!line) continue;
      const event = JSON.parse(line.slice(6));
      if (event.type === "error") throw new Error(event.error);
      handlers[event.type]?.(event);
    }
  }
}

function Composer({ threadId, status, onSend, onStop }) {
  const { t } = useLanguage();
  const controller = usePromptInputController();
  const textareaRef = useRef(null);
  useEffect(() => { textareaRef.current?.focus(); }, [threadId, status]);
  return <PromptInput className="milichat-prompt" onSubmit={async (message) => {
    const text = message.text.trim();
    if (!text || status === "submitted" || status === "streaming") return;
    controller.clear();
    await onSend(text);
  }}>
    <PromptInputTextarea ref={textareaRef} autoFocus className="milichat-textarea" placeholder={t("chat.placeholder")} aria-label={t("chat.placeholder")} disabled={status === "submitted"} />
    <PromptInputFooter className="milichat-prompt-footer"><span className="chat-persistence">{t("chat.persistence")}</span><PromptInputSubmit className="milichat-submit" status={status} onStop={onStop} disabled={status === "ready" && false} aria-label={status === "streaming" || status === "submitted" ? t("chat.stop") : t("chat.send")} /></PromptInputFooter>
  </PromptInput>;
}

function ChatWindow({ thread, initialDraft, onPersist }) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState(thread.messages);
  const [status, setStatus] = useState("ready");
  const [error, setError] = useState("");
  const [chatLanguage, setChatLanguage] = useState("auto");
  const abortRef = useRef(null);
  const messagesRef = useRef(messages);
  const sourcesRef = useRef([]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function applyMessages(next, persist = false) {
    const value = typeof next === "function" ? next(messagesRef.current) : next;
    messagesRef.current = value;
    setMessages(value);
    if (persist) onPersist(value);
  }

  async function send(text) {
    setError("");
    sourcesRef.current = [];
    const user = makeMessage("user", text);
    const assistant = makeMessage("assistant");
    const history = messagesRef.current.slice(-12).map((item) => ({ role: item.role, content: messageText(item) }));
    applyMessages((current) => [...current, user], true);
    setStatus("submitted");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/public/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: text, language: chatLanguage, history }), signal: controller.signal });
      applyMessages((current) => [...current, assistant]);
      setStatus("streaming");
      await readStream(response, {
        meta(event) { sourcesRef.current = event.sources || []; applyMessages((current) => current.map((item) => item.id === assistant.id ? { ...item, sources: sourcesRef.current } : item)); },
        delta(event) { applyMessages((current) => current.map((item) => item.id === assistant.id ? { ...item, parts: [{ type: "text", text: messageText(item) + event.text }] } : item)); },
        done() {},
      });
      setStatus("ready");
      onPersist(messagesRef.current);
    } catch (caught) {
      if (caught.name === "AbortError") {
        setStatus("ready");
        onPersist(messagesRef.current);
      } else {
        console.error("MiliChat request failed", caught);
        if (!messagesRef.current.some((item) => item.id === assistant.id)) applyMessages((current) => [...current, assistant]);
        setStatus("error");
        setError(caught.message === "rate_limit" ? t("chat.rateLimit") : t("chat.error"));
        onPersist(messagesRef.current);
      }
    } finally { abortRef.current = null; }
  }

  return <section className="chat-main" aria-label={t("chat.name")}>
    <header className="chat-header"><div className="chat-agent"><span className="mili-mark" aria-hidden="true">MC</span><div><strong>{t("chat.name")}</strong><small>{t("chat.role")}</small></div></div><Link className="icon-button" to="/" aria-label={t("common.backHome")}><ArrowLeft className="icon" /></Link></header>
    <Conversation className="chat-messages"><ConversationContent>
      {messages.length === 0 ? <ConversationEmptyState><div className="chat-welcome"><span className="mili-mark" aria-hidden="true">MC</span><p>{t("chat.welcome")}</p><div className="chat-suggestions">{t("aiLab.examples").map((question) => <button className="chat-suggestion" type="button" key={question} onClick={() => send(question)}>{question}</button>)}</div></div></ConversationEmptyState> : messages.map((message) => {
        const text = messageText(message);
        if (message.role === "assistant" && !text && status !== "error") return null;
        return <Message className={`chat-message ${message.role}`} from={message.role} key={message.id}><MessageContent className="message-content">{text && (message.role === "assistant" ? <MessageResponse>{text}</MessageResponse> : text)}</MessageContent>{message.sources?.length > 0 && <div className="message-sources"><strong>{t("chat.sources")}</strong>{message.sources.slice(0, 6).map((source) => <span className="source-item" key={`${message.id}-${source.id}`}>{source.original_filename}{source.page_start ? ` · p. ${source.page_start}` : ""}</span>)}</div>}{text && <MessageActions><MessageAction label={t("common.copy")} onClick={() => navigator.clipboard.writeText(text)}><Copy className="icon" /></MessageAction></MessageActions>}</Message>;
      })}
      {status === "submitted" && <Shimmer className="chat-thinking">{t("chat.thinking")}</Shimmer>}
      {error && <p className="chat-error" role="alert">{error}</p>}
    </ConversationContent><ConversationScrollButton aria-label={t("hero.scroll")} /></Conversation>
    <div className="chat-composer"><div className="chat-language-row"><select className="chat-language-select" aria-label={t("language.label")} value={chatLanguage} onChange={(event) => setChatLanguage(event.target.value)}><option value="auto">{t("chat.languageAuto")}</option><option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option><option value="ar">العربية</option></select><span className="chat-persistence">{t("chat.languageNotice")}</span></div><PromptInputProvider key={thread.id} initialInput={initialDraft}><Composer threadId={thread.id} status={status} onSend={send} onStop={() => abortRef.current?.abort()} /></PromptInputProvider></div>
  </section>;
}

export default function MiliChat({ threadId }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [threads, setThreads] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    let stored = readThreads();
    if (!stored.some((thread) => thread.id === threadId)) {
      stored = [createThread(threadId, t("chat.threadTitle")), ...stored];
      writeThreads(stored);
    }
    const pending = window.sessionStorage.getItem(`milichat-draft:${threadId}`) || "";
    window.sessionStorage.removeItem(`milichat-draft:${threadId}`);
    setDraft(pending);
    setThreads(stored);
    setLoaded(true);
  }, [threadId, t]);

  function persist(messages) {
    setThreads((current) => {
      const firstUser = messages.find((message) => message.role === "user");
      const next = current.map((thread) => thread.id === threadId ? { ...thread, messages, title: firstUser ? titleFromMessage(messageText(firstUser)) : thread.title, updatedAt: new Date().toISOString() } : thread);
      writeThreads(next);
      return next;
    });
  }

  function newThread() {
    const thread = createThread(undefined, t("chat.threadTitle"));
    const next = [thread, ...threads];
    writeThreads(next);
    setThreads(next);
    navigate({ to: "/chat/$threadId", params: { threadId: thread.id } });
  }

  function removeThread(id) {
    const remaining = threads.filter((thread) => thread.id !== id);
    if (!remaining.length) remaining.push(createThread(undefined, t("chat.threadTitle")));
    writeThreads(remaining);
    setThreads(remaining);
    if (id === threadId) navigate({ to: "/chat/$threadId", params: { threadId: remaining[0].id } });
  }

  const active = threads.find((thread) => thread.id === threadId);
  return <main className="chat-page"><div className="chat-page-shell"><aside className="thread-sidebar"><div className="thread-sidebar-brand"><Link className="brand" to="/"><span className="brand-monogram">BW</span><span className="brand-name">BINIYAM</span></Link></div><button className="thread-new" type="button" onClick={newThread}><Plus className="icon" />{t("chat.new")}</button><h2 className="footer-title">{t("chat.threads")}</h2><div className="thread-list">{threads.map((thread) => <div className={`thread-row ${thread.id === threadId ? "active" : ""}`} key={thread.id}><Link className="thread-select" to="/chat/$threadId" params={{ threadId: thread.id }}>{thread.title}</Link><button className="thread-delete" type="button" aria-label={`${t("chat.deleteThread")}: ${thread.title}`} onClick={() => removeThread(thread.id)}><Trash2 className="icon" /></button></div>)}</div></aside>{loaded && active ? <ChatWindow key={threadId} thread={active} initialDraft={draft} onPersist={persist} /> : <div className="empty-state">{t("common.loading")}</div>}</div></main>;
}
