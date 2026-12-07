import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Minus, Sparkles, Trash2, X, ChevronUp } from "lucide-react";

import useAIChat from "../../hooks/useAIChat";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import SuggestedPrompts from "./SuggestedPrompts";
import TypingIndicator from "./TypingIndicator";
import "../../styles/ai.css";

// Globally mounted assistant (rendered once, in Layout). Three states:
//   closed     -> only the floating launcher is visible
//   open       -> 400px panel on the right (full screen on phones)
//   minimized  -> a slim bar docked bottom-right; the conversation is kept
export default function AISidebar() {
  const { pathname } = useLocation();
  const { messages, loading, panel, unread, resetKey, send, retry, clearChat, openPanel, closePanel, minimizePanel } =
    useAIChat();

  const scrollRef = useRef(null);
  const launcherRef = useRef(null);
  const wasOpen = useRef(false);

  // /ai is already the full-page assistant, so the floating one steps aside.
  const hidden = pathname === "/ai";
  const open = panel === "open" && !hidden;
  const minimized = panel === "minimized" && !hidden;
  const empty = messages.length === 0;

  // Keep the newest message in view, including when the panel is opened.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !open) return;
    el.scrollTo({ top: el.scrollHeight, behavior: wasOpen.current ? "smooth" : "auto" });
  }, [messages, loading, open]);

  // Escape closes; phones lock the page behind the full-screen chat.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && minimizePanel();
    document.addEventListener("keydown", onKey);
    const mobile = window.matchMedia("(max-width: 640px)").matches;
    if (mobile) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, minimizePanel]);

  // Return focus to the launcher after closing with the keyboard.
  useEffect(() => {
    if (wasOpen.current && !open && !minimized) launcherRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open, minimized]);

  if (hidden) return null;

  return (
    <div className="aisb">
      <button
        ref={launcherRef}
        type="button"
        className={`aisb-launcher${panel === "closed" ? "" : " is-away"}`}
        onClick={openPanel}
        aria-label={unread ? "Open Suveetu AI (new reply)" : "Open Suveetu AI"}
        aria-expanded={open}
        aria-controls="aisb-panel"
        tabIndex={panel === "closed" ? 0 : -1}
      >
        <Sparkles size={18} aria-hidden="true" />
        <span className="aisb-launcher-label">Ask Suveetu AI</span>
        {unread ? <span className="aisb-dot" aria-hidden="true" /> : null}
      </button>

      <div className={`aisb-dock${minimized ? " is-shown" : ""}`} inert={!minimized}>
        <button type="button" className="aisb-dock-main" onClick={openPanel} aria-label="Expand Suveetu AI">
          <Sparkles size={16} aria-hidden="true" />
          <span>Suveetu AI</span>
          {unread ? <span className="aisb-dot is-inline" aria-hidden="true" /> : null}
          <ChevronUp size={16} aria-hidden="true" />
        </button>
        <button type="button" className="aisb-icon" onClick={closePanel} aria-label="Close Suveetu AI">
          <X size={16} />
        </button>
      </div>

      <aside
        id="aisb-panel"
        className={`aisb-panel${open ? " is-open" : ""}`}
        aria-label="Suveetu AI assistant"
        aria-hidden={!open}
        inert={!open}
      >
        <header className="aisb-head">
          <div className="aisb-title">
            <span className="aisb-mark" aria-hidden="true"><Sparkles size={15} /></span>
            <div>
              <strong>Suveetu AI</strong>
              <small>Ask anything, or find a Short</small>
            </div>
          </div>
          <div className="aisb-actions">
            <button type="button" className="aisb-icon" onClick={clearChat} disabled={empty && !loading} aria-label="Clear conversation" title="Clear conversation">
              <Trash2 size={16} />
            </button>
            <button type="button" className="aisb-icon" onClick={minimizePanel} aria-label="Minimize" title="Minimize">
              <Minus size={17} />
            </button>
            <button type="button" className="aisb-icon" onClick={closePanel} aria-label="Close" title="Close">
              <X size={17} />
            </button>
          </div>
        </header>

        <div className="aisb-scroll" ref={scrollRef} role="log" aria-live="polite" aria-label="Conversation">
          {empty ? (
            <div className="aisb-welcome">
              <h2>Hey! Welcome to <em>Suveetu AI.</em></h2>
              <p>What would you like to explore today? Ask me anything, learn something new, or discover your next favourite Short.</p>
              <SuggestedPrompts onSelect={send} disabled={loading} />
            </div>
          ) : (
            <div className="ai-thread">
              {messages.map((m, i) => (
                <ChatMessage
                  key={m.id}
                  message={m}
                  onRetry={m.isError && i === messages.length - 1 && !loading ? () => retry(i) : undefined}
                />
              ))}
              {loading ? <TypingIndicator /> : null}
            </div>
          )}
        </div>

        <div className="aisb-dock-input">
          <ChatInput onSend={send} disabled={loading} focusKey={`${resetKey}-${open}`} />
          <p className="ai-foot">Enter to send, Shift+Enter for a new line</p>
        </div>
      </aside>
    </div>
  );
}
