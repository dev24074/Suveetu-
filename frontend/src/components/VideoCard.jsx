import { Play } from "lucide-react";
import { formatDate } from "../utils/format";

// A 9:16 Short. The whole card is one button that hands the video to the page
// (which opens the preview modal). Thumbnails and titles come from the API.
export default function VideoCard({ video, onSelect, priority = false, badge, showDate = true }) {
  const date = showDate ? formatDate(video.published_at) : "";
  return (
    <button type="button" className="vcard" onClick={() => onSelect(video)}>
      <span className="vcard-frame">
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
        ) : (
          <span className="vcard-fallback" aria-hidden="true">SUVEETU</span>
        )}
        <span className="vcard-shade" aria-hidden="true" />
        <span className="vcard-play" aria-hidden="true">
          <Play size={20} fill="currentColor" />
        </span>
        {badge ? <span className="vcard-badge">{badge}</span> : null}
      </span>
      <span className="vcard-meta">
        {date ? <time dateTime={video.published_at}>{date}</time> : null}
        <span className="vcard-title">{video.title}</span>
      </span>
    </button>
  );
}

export function VideoCardSkeleton({ count = 6 }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="vcard is-skeleton" key={i} aria-hidden="true">
      <span className="vcard-frame" />
      <span className="vcard-meta"><span className="vcard-line" /><span className="vcard-line is-short" /></span>
    </div>
  ));
}
