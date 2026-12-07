import { useEffect, useId, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const MAX_LENGTH = 2000;

export default function ChatInput({ onSend, disabled, focusKey }) {
  const inputId = useId();
  const [value, setValue] = useState("");
  const ref = useRef(null);
  const canSend = value.trim().length > 0 && !disabled;

  // Auto-grow up to a limit.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  // Return focus to the box when a reply arrives or the chat is cleared.
  useEffect(() => {
    if (!disabled) ref.current?.focus({ preventScroll: true });
  }, [disabled, focusKey]);

  const submit = () => {
    if (!canSend) return;
    onSend(value);
    setValue("");
  };

  return (
    <div className="ai-input">
      <label className="sr-only" htmlFor={inputId}>Message Suveetu AI</label>
      <textarea
        id={inputId}
        ref={ref}
        rows={1}
        value={value}
        maxLength={MAX_LENGTH}
        placeholder="Ask me anything..."
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <button type="button" className="ai-send" onClick={submit} disabled={!canSend} aria-label="Send message">
        <ArrowUp size={18} />
      </button>
    </div>
  );
}
