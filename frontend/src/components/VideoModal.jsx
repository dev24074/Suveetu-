import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, X } from "lucide-react";
import { formatDate } from "../utils/format";

const embedUrl = (video) =>
  video?.youtube_video_id
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtube_video_id)}?autoplay=1&rel=0`
    : "";

const FOCUSABLE = 'a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

// Preview dialog for a Short (same YouTube embed the Explore page always used).
// Esc or a click outside closes it, focus is kept inside and handed back after.
export default function VideoModal({ video, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    const lock = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...(dialogRef.current?.querySelectorAll(FOCUSABLE) || [])];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = lock;
      previous?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  if (!video) return null;
  const src = embedUrl(video);
  const date = formatDate(video.published_at);

  return createPortal(
    <div
      className="vmodal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} className="vmodal" role="dialog" aria-modal="true" aria-label={video.title}>
        <div className="vmodal-head">
          <div>
            <span className="eyebrow">Now playing</span>
            <h2>{video.title}</h2>
          </div>
          <button ref={closeRef} type="button" className="vmodal-close" onClick={onClose} aria-label="Close preview">
            <X size={20} />
          </button>
        </div>

        <div className="vmodal-player">
          {src ? (
            <iframe
              src={src}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <p>Video preview is unavailable.</p>
          )}
        </div>

        <div className="vmodal-foot">
          <span>{date}</span>
          {video.video_url ? (
            <a href={video.video_url} target="_blank" rel="noopener noreferrer" className="text-link">
              Watch on YouTube <ExternalLink size={15} aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
