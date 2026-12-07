import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Compass, Play, Sparkles, UserRound } from "lucide-react";

import useYouTubeVideos from "../hooks/useYouTubeVideos";
import useAIChat from "../hooks/useAIChat";
import useHeroMode from "../hooks/useHeroMode";
import useHeroProgress from "../hooks/useHeroProgress";
import useCastHighlights from "../hooks/useCastHighlights";
import usePageTitle from "../hooks/usePageTitle";
import { CHANNEL_URL, INSTAGRAM_URL } from "../config/social";

import HeroStage from "../components/HeroStage";
import FrameCluster from "../components/FrameCluster";
import CastSlices from "../components/CastSlices";
import VideoTile from "../components/VideoTile";
import VideoModal from "../components/VideoModal";
import QuoteBanner from "../components/editorial/QuoteBanner";
import SplitStory from "../components/editorial/SplitStory";
import SectionHeading from "../components/ui/SectionHeading";
import StateMessage from "../components/ui/StateMessage";
import Reveal from "../components/ui/Reveal";
import "../styles/pages/home.css";

export default function Home() {
  usePageTitle("");
  const { videos, loading, error } = useYouTubeVideos();
  const { openPanel } = useAIChat();
  const cast = useCastHighlights(4);
  const [selected, setSelected] = useState(null);

  const heroRef = useRef(null);
  const mode = useHeroMode();
  const tall = mode === "webgl" && (loading || videos.length > 0);
  const progress = useHeroProgress(heroRef, tall);

  const ready = !loading && !error;
  const featured = ready ? videos[0] : null;
  const tiles = ready ? videos.slice(1, 4) : [];

  return (
    <>
      {/* 1. HERO: existing 3D scene with its CSS fallback */}
      <section ref={heroRef} className={`hero-cinema${tall ? " is-tall" : ""}`} aria-labelledby="hero-title">
        <div className="hero-cinema-sticky">
          <HeroStage
            videos={videos}
            loading={loading}
            progress={progress}
            fallback={<FrameCluster videos={videos} loading={loading} className="fc-hero" />}
          />
          <div className="hero-cinema-shade" aria-hidden="true" />
          <div className="hero-beam" aria-hidden="true" />
          <div className="hero-grain" aria-hidden="true" />

          <div className="hero-cinema-copy">
            <span className="eyebrow">Suveetu · Short films</span>
            <h1 id="hero-title" className="hero-title">
              <span>Life looks</span>{" "}
              <span className="ht-outline">better in</span>{" "}
              <span className="ht-gradient">frames.</span>
            </h1>
            <p className="hero-lede">
              Stories worth stopping for. Places worth dreaming about. Little moments that stay with you long
              after the scroll.
            </p>
            <div className="hero-actions">
              <Link to="/explore" className="btn btn-primary hero-cta">
                Explore Shorts
                <ArrowUpRight size={19} />
              </Link>
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
                <Play size={13} fill="currentColor" />
                Watch on YouTube
              </a>
            </div>
          </div>

          {tall && (
            <div className="hero-cinema-hint" aria-hidden="true">
              <span className="hero-cinema-hint-line" />
              Scroll to step inside
            </div>
          )}
        </div>
      </section>

      {/* TAPE: the four things Suveetu is about (see About) */}
      <div className="tape" aria-hidden="true">
        <div className="tape-band">
          <div className="tape-track">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i}>Stories ✦ People ✦ Creativity ✦ Memories ✦</span>
            ))}
          </div>
        </div>
      </div>

      {/* 2. INTRODUCTION */}
      <Reveal as="section" className="hm-intro" aria-labelledby="intro-title">
        <div>
          <span className="eyebrow">Welcome to Suveetu</span>
          <h2 id="intro-title" className="hm-intro-statement">
            A creative space for <em>entertainment, unexpected laughter, friendships</em> and stories worth
            remembering.
          </h2>
        </div>
        <div className="hm-intro-side">
          <p>
            Every Short from the channel, gathered in one quiet place so you can wander through them at your own
            pace.
          </p>
          {ready && videos.length > 0 ? (
            <p className="hm-intro-count">
              <strong>{videos.length}</strong> {videos.length === 1 ? "Short" : "Shorts"} in the library
            </p>
          ) : null}
          <Link to="/about" className="text-link">
            Read our story <ArrowRight size={15} />
          </Link>
        </div>
      </Reveal>

      {/* 3. FEATURED SHORTS */}
      <section className="hm-featured" aria-labelledby="featured-title">
        <SectionHeading
          id="featured-title"
          title={<>Fresh off<br />the reel</>}
          action={
            <Link to="/explore" className="text-link">
              See every Short <ArrowUpRight size={15} />
            </Link>
          }
        >
          The newest Shorts from the channel. Click one to play it right here.
        </SectionHeading>

        {loading && (
          <div className="bento is-skeleton" aria-hidden="true">
            <div className="tile is-big" />
            <div className="tile" />
            <div className="tile" />
            <div className="tile" />
          </div>
        )}

        {!loading && error && (
          <StateMessage tone="error" title="The library didn't load">{error}</StateMessage>
        )}

        {ready && videos.length === 0 && (
          <StateMessage
            title="No Shorts yet"
            action={
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
                Visit the channel
              </a>
            }
          >
            New videos appear here as soon as the channel syncs.
          </StateMessage>
        )}

        {featured && (
          <Reveal className="bento">
            <VideoTile video={featured} onSelect={setSelected} big priority badge="Latest" />
            {tiles.slice(0, 2).map((video) => (
              <VideoTile key={video.youtube_video_id || video.id} video={video} onSelect={setSelected} />
            ))}
            <div className="tile-text">
              <p>
                Short on time. <em>Long on feeling.</em>
              </p>
            </div>
            {tiles.slice(2).map((video) => (
              <VideoTile key={video.youtube_video_id || video.id} video={video} onSelect={setSelected} />
            ))}
          </Reveal>
        )}
      </section>

      {/* 4. EDITORIAL STATEMENT */}
      <QuoteBanner caption="The idea behind Suveetu">
        Every frame has a story. <em>Every story deserves an audience.</em>
      </QuoteBanner>

      {/* 5. WAYS IN */}
      <section className="hm-paths" aria-labelledby="paths-title">
        <SectionHeading id="paths-title" eyebrow="Start here" title={<>Choose your <em>way in.</em></>}>
          Wander at your own pace, meet the people, or just ask.
        </SectionHeading>
        <div className="hm-path-grid">
          <Reveal as="div" className="hm-path-wrap">
            <Link to="/explore" className="hm-path">
              <Compass size={26} aria-hidden="true" />
              <h3>Browse every Short</h3>
              <p>Search the full library and play anything in a click.</p>
              <ArrowUpRight className="hm-path-arrow" size={22} aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal as="div" className="hm-path-wrap" delay={90}>
            <Link to="/cast" className="hm-path">
              <UserRound size={26} aria-hidden="true" />
              <h3>Meet the people</h3>
              <p>The faces and the crew behind the stories.</p>
              <ArrowUpRight className="hm-path-arrow" size={22} aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal as="div" className="hm-path-wrap" delay={180}>
            <button type="button" className="hm-path" onClick={openPanel} aria-controls="aisb-panel">
              <Sparkles size={26} aria-hidden="true" />
              <h3>Ask Suveetu AI</h3>
              <p>Tell it what you are in the mood for and it picks Shorts from the channel.</p>
              <ArrowUpRight className="hm-path-arrow" size={22} aria-hidden="true" />
            </button>
          </Reveal>
        </div>
      </section>

      {/* 6. CREATIVE MINDS */}
      <SplitStory
        eyebrow="The creators"
        title={<>Behind every great story is <em>a creative mind.</em></>}
        media={
          <img
            src="/assets/group_ghibili_image.webp"
            alt="An illustration of the friends behind Suveetu"
            loading="lazy"
            decoding="async"
          />
        }
        actions={
          <>
            <Link to="/creators" className="btn btn-primary">
              About the channel <ArrowUpRight size={17} />
            </Link>
            <Link to="/about" className="btn btn-quiet">Our story</Link>
          </>
        }
      >
        It began as a group of friends and grew into a family connected by memories, laughter and a shared passion
        for creativity.
      </SplitStory>

      {/* 7. CAST HIGHLIGHTS (shown only when the Cast API returns members) */}
      {cast.length > 0 && (
        <section className="hm-cast" aria-labelledby="cast-title">
          <SectionHeading
            id="cast-title"
            eyebrow="The cast"
            title={<>The faces<br />behind it</>}
            action={
              <Link to="/cast" className="text-link">
                Meet the full cast <ArrowUpRight size={15} />
              </Link>
            }
          />
          <CastSlices members={cast} />
        </section>
      )}

      {/* 8. VISION */}
      <QuoteBanner align="left" size="md" caption="Where Suveetu is headed">
        Our bigger dream is to tell meaningful stories and{" "}
        <em>entertain people in ways they will remember.</em>
      </QuoteBanner>

      {/* 9. FINAL CTA */}
      <Reveal as="section" className="hm-closing">
        <h2 className="hm-closing-title">
          <span>Start</span>{" "}
          <span className="ht-outline">watching.</span>
        </h2>
        <p className="hero-lede">Not just another scroll. A place for moments worth keeping.</p>
        <div className="hero-actions">
          <Link to="/explore" className="btn btn-primary">
            Start exploring <ArrowUpRight size={17} />
          </Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
            Follow on Instagram
          </a>
        </div>
      </Reveal>

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
