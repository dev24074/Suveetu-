import { useEffect, useState } from "react";
import { getCastMembers } from "../services/api";

// First `limit` members from the public Cast endpoint (the same one the Cast
// page uses). Returns an empty list while loading or if the request fails,
// so callers simply hide their section.
export default function useCastHighlights(limit) {
  const [members, setMembers] = useState([]);
  useEffect(() => {
    let active = true;
    getCastMembers()
      .then((data) => active && setMembers(Array.isArray(data) ? data.slice(0, limit) : []))
      .catch(() => {
        /* The section simply stays hidden when the cast cannot be loaded. */
      });
    return () => {
      active = false;
    };
  }, [limit]);
  return members;
}
