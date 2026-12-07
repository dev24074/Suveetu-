import { useEffect, useState } from "react";
import { getYouTubeVideos } from "../services/api";

// Loads videos from the existing /youtube/videos endpoint and refreshes
// every 15 seconds (same cadence as the original pages).
export default function useYouTubeVideos({ pollMs = 15000 } = {}) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await getYouTubeVideos();
        if (!active) return;
        setVideos(Array.isArray(data) ? data : []);
        setError("");
      } catch {
        if (active) setError("We couldn't reach the Shorts library. Check that the backend is running, then try again.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    const id = setInterval(load, pollMs);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pollMs]);

  return { videos, loading, error };
}
