import { Play } from "lucide-react";

import { CHANNEL_URL } from "../config/social";
import { parallaxProps } from "../utils/tilt";

// Lightweight CSS-3D composition of the channel's real latest videos: layered
// frames at different depths with pointer parallax. Used where WebGL is not
// appropriate (phones, reduced motion, no WebGL) and as the Creators backdrop.
export default function FrameCluster({ videos, loading, className = "" }) {
  const frames = videos.filter((v) => v?.video_url).slice(0, 5);

  if (loading) {
    return (
      <div className={`fc ${className}`} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`fc-frame fc-${i} is-skeleton`} />
        ))}
      </div>
    );
  }

  if (frames.length === 0) {
    return (
      <div className={`fc ${className}`}>
        <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="fc-frame fc-1 fc-empty">
          <Play size={22} fill="currentColor" aria-hidden="true" />
          <span>Watch Suveetu on YouTube</span>
        </a>
      </div>
    );
  }

  return (
    <div className={`fc ${className}`} {...parallaxProps}>
      {frames.map((video, i) => (
        <a
          key={video.youtube_video_id}
          href={video.video_url}
          target="_blank"
          rel="noopener noreferrer"
          className={`fc-frame fc-${i}`}
          aria-label={`${video.title} (opens on YouTube)`}
        >
          {video.thumbnail_url && <img src={video.thumbnail_url} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" />}
          <span className="fc-shade" aria-hidden="true" />
          <span className="fc-play" aria-hidden="true">
            <Play size={16} fill="currentColor" />
          </span>
        </a>
      ))}
    </div>
  );
}
