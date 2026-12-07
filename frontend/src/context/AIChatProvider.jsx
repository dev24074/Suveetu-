import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { describeAIError, sendAIMessage } from "../services/api"; 
import { AIChatContext } from "./AIChatContext";

const HISTORY_LIMIT = 12;
const STORAGE_KEY = "suveetu.ai.chat.v1";
const STORED_MAX = 40;

const nextId = () => `m${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// Turns the visible conversation into the history sent to the backend.
// Videos shown earlier are appended to the assistant turn as plain text so a
// follow-up like "show me the latest one" can refer back to them.
function buildHistory(messages) {
  return messages
    .filter((m) => !m.isError && (m.content || m.videos?.length))
    .slice(-HISTORY_LIMIT)
    .map((m) => {
      let content = m.content || "";
      if (m.role === "assistant" && m.videos?.length) {
        const list = m.videos
          .map((v) => `${v.title}${v.published_at ? ` (${v.published_at})` : ""} - ${v.video_url}`)
          .join("; ");
        content = `${content}\n[Videos shown to the user: ${list}]`.trim();
      }
      return { role: m.role, content };
    });
}

// Conversation survives page navigation (the provider never unmounts) and a
// browser refresh (sessionStorage, cleared when the tab closes).
function loadStored() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => m && m.id && m.role) : [];
  } catch {
    return [];
  }
}

export default function AIChatProvider({ children }) {
  const [messages, setMessages] = useState(loadStored);
  const [loading, setLoading] = useState(false);
  const [panel, setPanel] = useState("closed"); // "closed" | "open" | "minimized"
  const [unread, setUnread] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const messagesRef = useRef(messages);
  const panelRef = useRef(panel);
  const pendingRef = useRef(false);
  const abortRef = useRef(null);

  const commit = useCallback((next) => {
    messagesRef.current = next;
    setMessages(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(-STORED_MAX)));
    } catch {
      /* storage full or blocked: the chat still works for this page view */
    }
  }, []);

  const setPanelState = useCallback((state) => {
    panelRef.current = state;
    setPanel(state);
    if (state === "open") setUnread(false);
  }, []);

  const send = useCallback(
    async (raw, { replaceFrom } = {}) => {
      const text = raw.trim();
      if (!text || pendingRef.current) return;
      pendingRef.current = true;
      setLoading(true);

      const base = replaceFrom != null ? messagesRef.current.slice(0, replaceFrom) : messagesRef.current;
      const history = buildHistory(base);
      commit([...base, { id: nextId(), role: "user", content: text }]);

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const { reply, videos } = await sendAIMessage({ message: text, history, signal: controller.signal });
        commit([...messagesRef.current, { id: nextId(), role: "assistant", content: reply, videos }]);
        if (panelRef.current !== "open") setUnread(true);
      } catch (err) {
        if (controller.signal.aborted) return; // chat was cleared
        console.error("Suveetu AI request failed:", err);
        commit([
          ...messagesRef.current,
          { id: nextId(), role: "assistant", content: describeAIError(err), isError: true, retryText: text },
        ]);
        if (panelRef.current !== "open") setUnread(true);
      } finally {
        if (abortRef.current === controller) {
          pendingRef.current = false;
          setLoading(false);
        }
      }
    },
    [commit]
  );

  const retry = useCallback(
    (index) => {
      const failed = messagesRef.current[index];
      if (!failed?.retryText) return;
      // Drop the failed reply and the user message before it, then resend.
      send(failed.retryText, { replaceFrom: index - 1 });
    },
    [send]
  );

  const clearChat = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    pendingRef.current = false;
    setLoading(false);
    setUnread(false);
    commit([]);
    setResetKey((k) => k + 1);
  }, [commit]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const value = useMemo(
    () => ({
      messages,
      loading,
      panel,
      unread,
      resetKey,
      send,
      retry,
      clearChat,
      openPanel: () => setPanelState("open"),
      closePanel: () => setPanelState("closed"),
      minimizePanel: () => setPanelState("minimized"),
      markRead: () => setUnread(false),
    }),
    [messages, loading, panel, unread, resetKey, send, retry, clearChat, setPanelState]
  );

  return <AIChatContext.Provider value={value}>{children}</AIChatContext.Provider>;
}
