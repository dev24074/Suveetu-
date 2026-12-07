import { useEffect } from "react";

// Sets the browser tab title for a page ("Explore — Suveetu").
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Suveetu` : "Suveetu — Life looks better in frames";
  }, [title]);
}
