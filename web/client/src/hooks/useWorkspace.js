import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api";

// All authenticated-workspace state and the actions that talk to the backend.
// Behaviour mirrors the original app: same endpoints, same optimistic message
// handling, same 3 s polling while attached documents are parsing.
export function useWorkspace() {
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [initError, setInitError] = useState("");
  const [initializing, setInitializing] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState(null); // { message, text }
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [library, setLibrary] = useState([]);
  const [libraryLoaded, setLibraryLoaded] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const creatingRef = useRef(false);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || { title: "New Chat", documents: [], messages: [] },
    [chats, activeChatId]
  );
  const currentDocs = activeChat.documents || [];

  const patchChat = useCallback((id, fn) => {
    setChats((prev) => prev.map((c) => (c.id === id ? { ...c, ...fn(c) } : c)));
  }, []);

  const createChat = useCallback(async () => {
    if (creatingRef.current) return null;
    creatingRef.current = true;
    try {
      const conv = await api.createConversation("New Chat");
      setChats((prev) => [{ ...conv, messages: conv.messages || [] }, ...prev]);
      setActiveChatId(conv.id);
      return conv.id;
    } catch (err) {
      setChatError({ message: err.message });
      return null;
    } finally {
      creatingRef.current = false;
    }
  }, []);

  const refreshLibrary = useCallback(async () => {
    try {
      const docs = await api.listDocuments();
      setLibrary(docs);
      setLibraryError("");
    } catch (err) {
      setLibraryError(err.message);
    } finally {
      setLibraryLoaded(true);
    }
  }, []);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [profile, convs] = await Promise.all([api.me(), api.listConversations()]);
        if (cancelled) return;
        setUser(profile);
        setChats(convs);
        if (convs.length > 0) setActiveChatId(convs[0].id);
        else await createChat();
      } catch (err) {
        if (!cancelled) setInitError(err.message);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    refreshLibrary();
    return () => {
      cancelled = true;
    };
  }, [createChat, refreshLibrary]);

  // Load messages + documents when switching conversations
  useEffect(() => {
    if (!activeChatId) return;
    let cancelled = false;
    (async () => {
      try {
        const [messages, details] = await Promise.all([api.listMessages(activeChatId), api.getConversation(activeChatId)]);
        if (!cancelled) patchChat(activeChatId, () => ({ messages, documents: details.documents || [], loaded: true }));
      } catch (err) {
        if (!cancelled) setChatError({ message: `Could not load this analysis: ${err.message}` });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeChatId, patchChat]);

  // Poll the active conversation while any attached document is parsing
  const parsingInChat = currentDocs.some((d) => d.status === "parsing");
  useEffect(() => {
    if (!parsingInChat || !activeChatId) return;
    const id = setInterval(async () => {
      try {
        const conv = await api.getConversation(activeChatId);
        patchChat(activeChatId, () => ({ documents: conv.documents }));
      } catch (e) {
        console.error("Document status polling failed", e);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [parsingInChat, activeChatId, patchChat]);

  // Poll the library while any document is parsing
  const parsingInLibrary = library.some((d) => d.status === "parsing");
  useEffect(() => {
    if (!parsingInLibrary) return;
    const id = setInterval(refreshLibrary, 4000);
    return () => clearInterval(id);
  }, [parsingInLibrary, refreshLibrary]);

  const send = useCallback(
    async (text) => {
      const content = text.trim();
      if (!content || sending || !activeChatId) return false;
      const chatId = activeChatId;
      const tempId = `user-${Date.now()}`;
      const userMsg = { id: tempId, role: "user", content };
      setChatError(null);
      patchChat(chatId, (c) => ({ messages: [...(c.messages || []), userMsg] }));
      setSending(true);
      try {
        const reply = await api.sendMessage(chatId, content);
        patchChat(chatId, (c) => ({
          messages: [...(c.messages || []).filter((m) => m.id !== tempId), userMsg, reply],
        }));
        return true;
      } catch (err) {
        // Same as before: drop the optimistic message, surface the error, keep the text for a retry.
        patchChat(chatId, (c) => ({ messages: (c.messages || []).filter((m) => m.id !== tempId) }));
        setChatError({ message: err.message, text: content });
        return false;
      } finally {
        setSending(false);
      }
    },
    [sending, activeChatId, patchChat]
  );

  const newChat = useCallback(() => {
    // An empty analysis is reused rather than creating another one (original behaviour).
    if (activeChat && activeChat.loaded && (activeChat.messages || []).length === 0) return activeChatId;
    return createChat();
  }, [activeChat, activeChatId, createChat]);

  const deleteChat = useCallback(
    async (id) => {
      try {
        await api.deleteConversation(id);
        const remaining = chats.filter((c) => c.id !== id);
        setChats(remaining);
        if (activeChatId === id) {
          if (remaining.length > 0) setActiveChatId(remaining[0].id);
          else createChat();
        }
      } catch (err) {
        setChatError({ message: `Could not delete: ${err.message}` });
      }
    },
    [chats, activeChatId, createChat]
  );

  const renameChat = useCallback(
    async (id, title) => {
      const t = title.trim();
      if (!t) return;
      try {
        const updated = await api.updateConversation(id, { title: t });
        patchChat(id, () => ({ title: updated.title }));
      } catch (err) {
        setChatError({ message: `Could not rename: ${err.message}` });
      }
    },
    [patchChat]
  );

  const togglePin = useCallback(
    async (id) => {
      const chat = chats.find((c) => c.id === id);
      if (!chat) return;
      try {
        const updated = await api.updateConversation(id, { pinned: !chat.pinned });
        patchChat(id, () => ({ pinned: updated.pinned }));
      } catch (err) {
        setChatError({ message: `Could not update pin: ${err.message}` });
      }
    },
    [chats, patchChat]
  );

  const attachDocument = useCallback(
    async (documentId, chatId = activeChatId) => {
      if (!chatId) return;
      const conv = await api.attachDocument(chatId, documentId);
      patchChat(chatId, () => ({ documents: conv.documents }));
    },
    [activeChatId, patchChat]
  );

  // Upload a PDF, then attach it to the current analysis. Re-uploading a file
  // whose earlier ingestion failed makes the backend retry it.
  const uploadFile = useCallback(
    async (file) => {
      if (!file) return null;
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
        setUploadError("Only PDF files are supported.");
        return null;
      }
      setUploading(true);
      setUploadError("");
      try {
        const doc = await api.uploadDocument(file);
        if (activeChatId) await attachDocument(doc.id);
        refreshLibrary();
        return doc;
      } catch (err) {
        setUploadError(err.message || "File upload failed");
        return null;
      } finally {
        setUploading(false);
      }
    },
    [activeChatId, attachDocument, refreshLibrary]
  );

  const sortedChats = useMemo(() => [...chats].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)), [chats]);

  return {
    user, chats: sortedChats, activeChat, activeChatId, setActiveChatId, currentDocs,
    initializing, initError, sending, chatError, setChatError, send,
    newChat, deleteChat, renameChat, togglePin,
    uploading, uploadError, setUploadError, uploadFile, attachDocument,
    library, libraryLoaded, libraryError, refreshLibrary,
  };
}
