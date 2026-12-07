import { RotateCcw, Sparkles } from "lucide-react";
import Markdown from "./Markdown";
import VideoRecommendations from "./VideoRecommendations";

export default function ChatMessage({ message, onRetry }) {
  if (message.role === "user") {
    return (
      <div className="ai-row is-user">
        <div className="ai-bubble">{message.content}</div>
      </div>
    );
  }
  return (
    <div className="ai-row is-ai">
      <span className="ai-avatar" aria-hidden="true"><Sparkles size={16} /></span>
      <div className={`ai-bubble${message.isError ? " is-error" : ""}`}>
        {message.isError ? <p className="ai-error-text">{message.content}</p> : null}
        {!message.isError && message.content ? <Markdown text={message.content} /> : null}
        <VideoRecommendations videos={message.videos} />
        {message.isError && onRetry ? (
          <button type="button" className="ai-retry" onClick={onRetry}>
            <RotateCcw size={14} /> Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}
