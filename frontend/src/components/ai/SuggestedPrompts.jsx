import { Brain, Clapperboard, Code, Film, Lightbulb, Search } from "lucide-react";

// Same prompts as before; the icons are decoration only.
const SUGGESTIONS = [
  { text: "Recommend a Short for me.", icon: Clapperboard },
  { text: "Show the latest Suveetu videos.", icon: Film },
  { text: "Explain artificial intelligence.", icon: Brain },
  { text: "Help me learn Python.", icon: Code },
  { text: "Find technology-related Shorts.", icon: Search },
  { text: "Tell me something interesting.", icon: Lightbulb },
];

export default function SuggestedPrompts({ onSelect, disabled }) {
  return (
    <div className="ai-suggestions" role="list">
      {SUGGESTIONS.map(({ text, icon: Icon }) => (
        <button
          key={text}
          type="button"
          role="listitem"
          className="ai-suggestion"
          disabled={disabled}
          onClick={() => onSelect(text)}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
}
