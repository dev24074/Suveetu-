import { Play } from "lucide-react";
import { formatDate } from "../utils/format";

// A 9:16 Shorts card. The whole card is a real link to the original
// YouTube URL, so it works with keyboard, middle-click and screen readers.
//
// variant="overlay"  title printed on the thumbnail (chat, compact grids)
// variant="caption"  title and date set below the thumbnail (galleries)
// variant="poster"   thumbnail only (the page supplies its own heading)
export default function YouTubeCard({ video, priority = false, variant = "overlay" }) {
  const date = variant === "caption" ? formatDate(video.published_at) : "";

  return (
    <a
      className={`short-card is-${variant}`}
      href={video.video_url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${video.title} (opens on YouTube)`}
    >
      <div className="short-frame">
        {video.thumbnail_url ? (
          <img
            src={video.thumbnail_url}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        ) : null}
        <span className="short-shade" aria-hidden="true" />
        <span className="short-play" aria-hidden="true">
          <Play size={20} fill="currentColor" />
        </span>
        {variant === "overlay" ? <h3 className="short-title">{video.title}</h3> : null}
      </div>

      {variant === "caption" ? (
        <div className="short-meta">
          {date ? <time dateTime={video.published_at}>{date}</time> : null}
          <h3 className="short-caption-title">{video.title}</h3>
        </div>
      ) : null}
    </a>
  );
}

export function CardSkeleton({ count = 6, caption = false }) {
  return (
    <div className="shorts-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="short-card is-skeleton" key={i}>
          <div className="short-frame" />
          {caption ? <div className="short-meta-skeleton" /> : null}
        </div>
      ))}
    </div>
  );
}
