import { Play } from "lucide-react";

// A large photographic tile for the Home bento grid. Same data and behaviour
// as VideoCard: it is one button that hands the video to the page.
export default function VideoTile({ video, onSelect, big = false, badge, priority = false }) {
  return (
    <button type="button" className={`tile${big ? " is-big" : ""}`} onClick={() => onSelect(video)}>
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
      <span className="tile-shade" aria-hidden="true" />
      <span className="tile-play" aria-hidden="true">
        <Play size={big ? 34 : 22} fill="currentColor" />
      </span>
      <span className="tile-cap">
        {badge ? <small>{badge}</small> : null}
        <span className="tile-title">{video.title}</span>
      </span>
    </button>
  );
}
