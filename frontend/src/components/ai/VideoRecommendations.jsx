import { ArrowUpRight } from "lucide-react";
import YouTubeCard from "../YouTubeCard";

function formatDate(value) {
  const d = new Date(value);
  if (!value || Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

// Renders nothing when there are no real videos.
export default function VideoRecommendations({ videos }) {
  if (!Array.isArray(videos) || videos.length === 0) return null;
  return (
    <div className="ai-videos">
      <p className="ai-videos-label">From the Suveetu library</p>
      <div className="ai-videos-grid">
        {videos.map((video) => {
          const date = formatDate(video.published_at);
          return (
            <div className="ai-video" key={video.video_url}>
              <YouTubeCard video={video} />
              <div className="ai-video-meta">
                {date ? <span>{date}</span> : <span />}
                <a href={video.video_url} target="_blank" rel="noopener noreferrer">
                  Watch <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
