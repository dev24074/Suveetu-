import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Play } from "lucide-react";

import useYouTubeVideos from "../hooks/useYouTubeVideos";
import usePageTitle from "../hooks/usePageTitle";
import useCastHighlights from "../hooks/useCastHighlights";
import { CHANNEL_URL, INSTAGRAM_URL } from "../config/social";

import FrameCluster from "../components/FrameCluster";
import CastSlices from "../components/CastSlices";
import VideoCard, { VideoCardSkeleton } from "../components/VideoCard";
import VideoModal from "../components/VideoModal";
import QuoteBanner from "../components/editorial/QuoteBanner";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import "../styles/pages/creators.css";

// Official profiles. Add more entries here and they appear automatically.
const SOCIALS = [
  {
    label: "YouTube",
    handle: "@Suveetu",
    href: CHANNEL_URL,
    text: "Every Short, the moment it is published.",
  },
  {
    label: "Instagram",
    handle: "@suveetu",
    href: INSTAGRAM_URL,
    text: "Where Suveetu began, with reels made to make someone smile.",
  },
];

export default function Creators() {
  usePageTitle("Creators");
  const { videos, loading } = useYouTubeVideos();
  const [selected, setSelected] = useState(null);
  const people = useCastHighlights(5);

  return (
    <>
      {/* Opening */}
      <section className="cr-hero">
        <div className="cr-hero-copy">
          <span className="eyebrow">The channel</span>
          <h1 className="display display-xl">
            A little world <em>of our own.</em>
          </h1>
          <p className="hero-lede">
            Suveetu is a home for short films about the things that make a day feel bigger than it was: a view, a
            feeling, a small moment you almost missed.
          </p>
          <div className="hero-actions">
            <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Visit the YouTube channel
              <ArrowUpRight size={17} />
            </a>
            <Link to="/explore" className="btn btn-quiet">
              <Play size={13} fill="currentColor" />
              Browse Shorts
            </Link>
          </div>
        </div>
        <FrameCluster videos={videos} loading={loading} className="fc-creators" />
      </section>

      {/* Statement */}
      <QuoteBanner caption="Original perspectives, one frame at a time">
        A space where <em>talent meets storytelling.</em>
      </QuoteBanner>

      {/* The approach */}
      <Reveal as="section" className="cr-story" aria-labelledby="cr-story-title">
        <div>
          <span className="eyebrow">The journey</span>
          <h2 id="cr-story-title" className="display">
            Stories worth stopping for. <em>Places worth dreaming about.</em>
          </h2>
        </div>
        <div className="cr-story-cols">
          <p>
            Every Short is made to be felt in a few seconds. No noise for the sake of noise: just a frame, a mood, and
            a reason to pause.
          </p>
          <p>
            Suveetu began on Instagram, with fun and humorous reels and one simple intention: to make someone smile.
            This site is the quiet room behind the channel, gathering every Short in one place.
          </p>
          <p>
            Want to know the people in front of and behind the camera?{" "}
            <Link to="/cast" className="text-link">
              Meet the cast <ArrowUpRight size={14} />
            </Link>
          </p>
        </div>
      </Reveal>

      {/* The people (shown only when the Cast API returns members) */}
      {people.length > 0 && (
        <section className="cr-people" aria-labelledby="cr-people-title">
          <SectionHeading
            id="cr-people-title"
            eyebrow="The creators"
            title={<>The people<br />behind the channel</>}
            action={
              <Link to="/cast" className="text-link">
                Meet the full cast <ArrowUpRight size={15} />
              </Link>
            }
          />
          <CastSlices members={people} />
        </section>
      )}

      {/* Where to follow */}
      <section className="cr-follow" aria-labelledby="follow-title">
        <SectionHeading id="follow-title" eyebrow="Follow along" title={<>Where new Shorts <em>land first.</em></>} />
        <ul className="cr-socials">
          {SOCIALS.map((s, i) => (
            <Reveal as="li" key={s.label} delay={i * 90}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="cr-social">
                <span className="cr-social-label">{s.label}</span>
                <span className="cr-social-handle">{s.handle}</span>
                <span className="cr-social-text">{s.text}</span>
                <ArrowUpRight className="cr-social-arrow" size={22} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Latest */}
      {(loading || videos.length > 0) && (
        <section className="cr-latest" aria-labelledby="creator-latest">
          <SectionHeading
            id="creator-latest"
            eyebrow="Fresh from the channel"
            title={<>Latest from <em>Suveetu</em></>}
            action={
              <Link to="/explore" className="text-link">
                See every Short <ArrowUpRight size={15} />
              </Link>
            }
          />
          <div className="cr-latest-grid">
            {loading ? (
              <VideoCardSkeleton count={4} />
            ) : (
              videos.slice(0, 4).map((video) => (
                <VideoCard key={video.youtube_video_id || video.id} video={video} onSelect={setSelected} />
              ))
            )}
          </div>
        </section>
      )}

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
