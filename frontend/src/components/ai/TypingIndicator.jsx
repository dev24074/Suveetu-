import { Sparkles } from "lucide-react";

export default function TypingIndicator() {
  return (
    <div className="ai-row is-ai" role="status" aria-label="Suveetu AI is typing">
      <span className="ai-avatar" aria-hidden="true"><Sparkles size={16} /></span>
      <div className="ai-bubble ai-typing" aria-hidden="true">
        <span /><span /><span />
      </div>
    </div>
  );
}
