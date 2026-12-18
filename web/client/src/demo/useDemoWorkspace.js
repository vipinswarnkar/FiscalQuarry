import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dataset from "./data/tcs-q1-fy27.json";
import { matchQuestion } from "./matcher";

// Frontend-only stand-in for hooks/useWorkspace.js. It returns the same shape so
// the real Sidebar, ChatView and ContextPanel render unchanged, but it never
// touches the network: answers come from the curated dataset and history lives
// in localStorage.

const STORAGE_KEY = "fiscalquarry-demo:v1";
const DOC = {
  id: dataset.document.id,
  filename: dataset.document.filename,
  content_hash: "demo",
  status: "ready",
  created_at: "2026-07-09T00:00:00Z",
};
const uid = (p) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const freshChat = (title = "TCS Q1 FY27 analysis") => ({
  id: uid("demo-chat"),
  title,
  pinned: false,
  created_at: new Date().toISOString(),
  documents: [DOC],
  messages: [],
  loaded: true,
});

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && Array.isArray(raw.chats) && raw.chats.length) {
      const chats = raw.chats.map((c) => ({ ...c, documents: [DOC], loaded: true, messages: (c.messages || []).filter((m) => !m.streaming) }));
      return { chats, activeChatId: chats.some((c) => c.id === raw.activeChatId) ? raw.activeChatId : chats[0].id };
    }
  } catch {
    /* corrupted storage: start fresh */
  }
  const chat = freshChat();
  return { chats: [chat], activeChatId: chat.id };
}

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function assistantFrom(entry) {
  if (!entry) {
    return { role: "assistant", content: dataset.unsupportedMessage, citations: [], demo: { provenance: "fallback", followUps: [] } };
  }
  return {
    role: "assistant",
    content: entry.answer,
    citations: entry.citations,
    demo: { entryId: entry.id, provenance: entry.provenance, followUps: entry.followUps || [] },
  };
}

export function useDemoWorkspace() {
  const initial = useMemo(load, []);
  const [chats, setChats] = useState(initial.chats);
  const [activeChatId, setActiveChatId] = useState(initial.activeChatId);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState(null);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Persist (only settled messages)
  useEffect(() => {
    if (sending) return;
    const save = chats.map(({ loaded, documents, ...c }) => ({ ...c, messages: c.messages.filter((m) => !m.streaming) }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ chats: save, activeChatId }));
    } catch {
      /* storage full or disabled: history just won't persist */
    }
  }, [chats, activeChatId, sending]);

  const activeChat = useMemo(() => chats.find((c) => c.id === activeChatId) || chats[0], [chats, activeChatId]);
  const patchChat = useCallback((id, fn) => setChats((prev) => prev.map((c) => (c.id === id ? { ...c, ...fn(c) } : c))), []);

  // Short pause, then type the prepared answer out. This is presentation only.
  const play = useCallback(
    (chatId, reply, replaceId = null) => {
      setSending(true);
      const id = replaceId || uid("demo-msg");
      const full = reply.content;
      const wait = setTimeout(() => {
        if (reducedMotion()) {
          patchChat(chatId, (c) => ({ messages: upsert(c.messages, { ...reply, id, created_at: new Date().toISOString() }) }));
          setSending(false);
          return;
        }
        const step = Math.max(3, Math.ceil(full.length / 110));
        let i = 0;
        const tick = () => {
          i = Math.min(full.length, i + step);
          const done = i >= full.length;
          patchChat(chatId, (c) => ({
            messages: upsert(c.messages, {
              ...reply,
              id,
              content: full.slice(0, i),
              citations: done ? reply.citations : [],
              streaming: !done,
              created_at: new Date().toISOString(),
            }),
          }));
          if (done) setSending(false);
          else timers.current.push(setTimeout(tick, 16));
        };
        tick();
      }, 650);
      timers.current.push(wait);
    },
    [patchChat]
  );

  const send = useCallback(
    async (text) => {
      const content = text.trim();
      if (!content || sending || !activeChat) return false;
      const chatId = activeChat.id;
      const lastEntry = [...activeChat.messages].reverse().find((m) => m.role === "assistant" && m.demo?.entryId)?.demo.entryId;
      const entry = matchQuestion(content, dataset.entries, lastEntry);
      setChatError(null);
      patchChat(chatId, (c) => ({
        title: c.messages.length === 0 && (c.title === "New analysis" || c.title.startsWith("TCS Q1")) ? content.slice(0, 48) : c.title,
        messages: [...c.messages, { id: uid("demo-user"), role: "user", content, created_at: new Date().toISOString() }],
      }));
      play(chatId, assistantFrom(entry));
      return true;
    },
    [sending, activeChat, patchChat, play]
  );

  const regenerate = useCallback(
    (messageId) => {
      if (sending || !activeChat) return;
      const msg = activeChat.messages.find((m) => m.id === messageId);
      if (!msg) return;
      const entry = dataset.entries.find((e) => e.id === msg.demo?.entryId);
      play(activeChat.id, assistantFrom(entry), messageId);
    },
    [sending, activeChat, play]
  );

  const newChat = useCallback(() => {
    if (activeChat && activeChat.messages.length === 0) return activeChat.id;
    const chat = freshChat("New analysis");
    setChats((prev) => [chat, ...prev]);
    setActiveChatId(chat.id);
    return chat.id;
  }, [activeChat]);

  const deleteChat = useCallback((id) => {
    setChats((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const chat = freshChat();
        setActiveChatId(chat.id);
        return [chat];
      }
      setActiveChatId((cur) => (cur === id ? remaining[0].id : cur));
      return remaining;
    });
  }, []);

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSending(false);
    setChatError(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    const chat = freshChat();
    setChats([chat]);
    setActiveChatId(chat.id);
  }, []);

  const sorted = useMemo(() => [...chats].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)), [chats]);
  const noop = useCallback(() => {}, []);

  return {
    demo: { document: dataset.document, entries: dataset.entries, regenerate, reset, status: dataset.status },
    user: { name: "Demo visitor", email: "No account needed" },
    chats: sorted,
    activeChat,
    activeChatId: activeChat?.id,
    setActiveChatId,
    currentDocs: [DOC],
    initializing: false,
    initError: "",
    sending,
    chatError,
    setChatError,
    send,
    newChat,
    deleteChat,
    renameChat: (id, title) => title.trim() && patchChat(id, () => ({ title: title.trim() })),
    togglePin: (id) => patchChat(id, (c) => ({ pinned: !c.pinned })),
    uploading: false,
    uploadError: "",
    setUploadError: noop,
    uploadFile: async () => null,
    attachDocument: async () => {},
    library: [DOC],
    libraryLoaded: true,
    libraryError: "",
    refreshLibrary: noop,
  };
}

function upsert(list, msg) {
  const i = list.findIndex((m) => m.id === msg.id);
  if (i === -1) return [...list, msg];
  const next = list.slice();
  next[i] = msg;
  return next;
}
