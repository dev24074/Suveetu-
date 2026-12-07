import { useContext } from "react";
import { AIChatContext } from "../context/AIChatContext";

export default function useAIChat() {
  const ctx = useContext(AIChatContext);
  if (!ctx) throw new Error("useAIChat must be used inside <AIChatProvider>");
  return ctx;
}
