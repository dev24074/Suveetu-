import { useEffect, useRef } from "react";
import { Sparkles, Trash2 } from "lucide-react";

import useAIChat from "../hooks/useAIChat";
import { CHANNEL_URL, INSTAGRAM_URL } from "../config/social";
import ChatMessage from "../components/ai/ChatMessage";
import ChatInput from "../components/ai/ChatInput";
import SuggestedPrompts from "../components/ai/SuggestedPrompts";
import TypingIndicator from "../components/ai/TypingIndicator";
import "../styles/ai.css";

// Full-page version of the assistant. It shares one conversation with the
// floating sidebar (see AIChatProvider), so nothing is lost moving between them.
export default function AI() {
  const { messages, loading, resetKey, send, retry, clearChat, markRead } = useAIChat();
  const scrollRef = useRef(null);

  useEffect(() => {
    document.title = "Suveetu AI — Ask anything";
    return () => {
      document.title = "Suveetu — Life looks better in frames";
    };
  }, []);

  useEffect(() => {
    markRead();
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading, markRead]);

  const empty = messages.length === 0;

  return (
    <section className="ai-page" aria-label="Suveetu AI">
      <header className="ai-header">
        <div className="ai-title">
          <span className="ai-title-mark" aria-hidden="true"><Sparkles size={18} /></span>
          <span>
            Suveetu AI
            <small>Ask anything, or find a Short</small>
          </span>
        </div>
        <button type="button" className="ai-clear" onClick={clearChat} disabled={empty && !loading}>
          <Trash2 size={15} /> Clear chat
        </button>
      </header>

      <div className="ai-scroll" ref={scrollRef} role="log" aria-live="polite" aria-label="Conversation">
        {empty ? (
          <div className="ai-welcome">
            <span className="ai-orb" aria-hidden="true"><Sparkles size={26} /></span>
            <h1 className="ai-welcome-title">
              Hey! Welcome to <em>Suveetu AI.</em> What would you like to explore today?
            </h1>
            <p className="ai-welcome-sub">Ask anything, learn something new, or discover your next favourite Short.</p>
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

      <div className="ai-dock">
        <ChatInput onSend={send} disabled={loading} focusKey={resetKey} />
        <p className="ai-foot">
          AI can make mistakes. Explore Suveetu on{" "}
          <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">YouTube</a> and{" "}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>.
        </p>
      </div>
    </section>
  );
}
