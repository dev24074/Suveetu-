import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Play, Search, Sparkles, X } from "lucide-react";

import useYouTubeVideos from "../hooks/useYouTubeVideos";
import useAIChat from "../hooks/useAIChat";
import usePageTitle from "../hooks/usePageTitle";
import { CHANNEL_URL } from "../config/social";

import VideoCard, { VideoCardSkeleton } from "../components/VideoCard";
import VideoModal from "../components/VideoModal";
import StateMessage from "../components/ui/StateMessage";
import Reveal from "../components/ui/Reveal";
import "../styles/pages/explore.css";

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "oldest", label: "Oldest" },
];

// Editorial pauses between groups of videos. Each shows once, in order, and
// only when enough videos follow it for the pause to make sense.
const DIVIDERS = [
  {
    after: 8,
    title: (
      <>
        Different perspectives. <em>Endless entertainment.</em>
      </>
    ),
    text: "Every Short is a small window into a different mood.",
  },
  {
    after: 20,
    title: (
      <>
        Not just videos. <em>Moments that stay with you.</em>
      </>
    ),
    text: "Take your time. The good ones are worth a second watch.",
  },
];
const MIN_AFTER_DIVIDER = 4;

export default function Explore() {
  usePageTitle("Explore");
  const { videos, loading, error } = useYouTubeVideos();
  const { openPanel } = useAIChat();

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [selected, setSelected] = useState(null);
  const inputRef = useRef(null);

  // "/" jumps to the search box (unless you are already typing somewhere).
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = videos.filter((video) =>
      q ? `${video.title || ""} ${video.description || ""}`.toLowerCase().includes(q) : true
    );
    const time = (video) => {
      const t = new Date(video.published_at).getTime();
      return Number.isNaN(t) ? 0 : t;
    };
    return [...filtered].sort((a, b) => (sort === "newest" ? time(b) - time(a) : time(a) - time(b)));
  }, [videos, query, sort]);

  const ready = !loading && !error;
  const searching = query.trim().length > 0;
  const dividers = DIVIDERS.filter((d) => results.length >= d.after + MIN_AFTER_DIVIDER);

  return (
    <div className="explore">
      {/* Introduction */}
      <header className="ex-intro">
        <span className="eyebrow">Suveetu Shorts</span>
        <h1 className="display display-lg">
          Find your next <em>favourite story.</em>
        </h1>
        <p className="hero-lede">Not just videos. Short films, honest laughs and quiet moments, all in one place.</p>
        <p className="ex-count" aria-live="polite">
          <strong>{loading ? "—" : videos.length}</strong>
          <span>{videos.length === 1 ? "Short" : "Shorts"} in the library</span>
        </p>
      </header>

      {/* Search + sort */}
      <div className="ex-toolbar" role="search">
        <label className="ex-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search Shorts</span>
          <input
            ref={inputRef}
            type="search"
            placeholder="Search by title or description"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button type="button" className="ex-search-clear" onClick={() => setQuery("")} aria-label="Clear search">
              <X size={15} />
            </button>
          ) : (
            <kbd aria-hidden="true">/</kbd>
          )}
        </label>

        <div className="chips" role="group" aria-label="Sort videos">
          {SORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip${sort === item.id ? " is-active" : ""}`}
              aria-pressed={sort === item.id}
              onClick={() => setSort(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {ready && videos.length > 0 && (
        <p className="ex-results">
          {searching ? (
            <>
              {results.length} {results.length === 1 ? "result" : "results"} for “{query.trim()}”
            </>
          ) : (
            <>
              {sort === "newest" ? "Newest first" : "Oldest first"} · {results.length}{" "}
              {results.length === 1 ? "video" : "videos"}
            </>
          )}
        </p>
      )}

      {loading && (
        <div className="ex-grid">
          <VideoCardSkeleton count={10} />
        </div>
      )}

      {!loading && error && <StateMessage tone="error" title="Unable to load videos">{error}</StateMessage>}

      {ready && videos.length === 0 && (
        <StateMessage
          title="No videos available yet"
          action={
            <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
              Visit the channel
            </a>
          }
        >
          New videos appear here as soon as the channel syncs.
        </StateMessage>
      )}

      {ready && videos.length > 0 && results.length === 0 && (
        <StateMessage
          title="No matching videos"
          action={
            <button type="button" className="btn btn-quiet" onClick={() => setQuery("")}>
              Clear search
            </button>
          }
        >
          Try another word, or clear the search to see everything.
        </StateMessage>
      )}

      {ready && results.length > 0 && (
        <div className="ex-grid">
          {results.map((video, index) => {
            const divider = dividers.find((d) => d.after === index);
            return (
              <Fragment key={video.youtube_video_id || video.id}>
                {divider ? (
                  <Reveal as="div" className="ex-divider">
                    <p className="ex-divider-title">{divider.title}</p>
                    <p className="ex-divider-text">{divider.text}</p>
                  </Reveal>
                ) : null}
                <VideoCard
                  video={video}
                  onSelect={setSelected}
                  priority={index < 5}
                  badge={index === 0 && sort === "newest" && !searching ? "Latest" : undefined}
                />
              </Fragment>
            );
          })}
        </div>
      )}

      {ready && videos.length > 0 && (
        <Reveal as="section" className="ex-end" aria-label="More ways to watch">
          <div>
            <h2 className="display">
              Still undecided? <em>Let Suveetu AI pick.</em>
            </h2>
            <p className="section-sub">Tell it your mood and it suggests Shorts from the channel.</p>
          </div>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={openPanel} aria-controls="aisb-panel">
              <Sparkles size={16} aria-hidden="true" />
              Ask Suveetu AI
            </button>
            <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
              <Play size={13} fill="currentColor" />
              Watch on YouTube
              <ArrowUpRight size={15} />
            </a>
          </div>
        </Reveal>
      )}

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
