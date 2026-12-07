import { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Clapperboard,
  Heart,
  Send,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import useYouTubeVideos from "../hooks/useYouTubeVideos";
import usePageTitle from "../hooks/usePageTitle";
import { submitContactMessage } from "../services/api";

import VideoCard, { VideoCardSkeleton } from "../components/VideoCard";
import VideoModal from "../components/VideoModal";
import QuoteBanner from "../components/editorial/QuoteBanner";
import SplitStory from "../components/editorial/SplitStory";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import "../styles/pages/about.css";

const INITIAL_CONTACT_FORM = {
  name: "",
  email: "",
  enquiry_type: "General",
  message: "",
};

function getContactError(error) {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item?.msg).filter(Boolean).join(" ");
  }

  if (!error?.response) {
    return "We couldn't reach the server. Please check your connection and try again.";
  }

  return "We couldn't send your message right now. Please try again.";
}

// The story, in the project's own words.
const JOURNEY = [
  {
    when: "11 years ago",
    text: "It all started with a friendship 11 years ago. What began as a group of friends slowly grew into something more: a family connected by memories, laughter and a shared passion for creativity.",
  },
  {
    when: "About 10 years ago",
    text: (
      <>
        About 10 years ago, we created our first short film. Unfortunately, circumstances beyond our control meant that
        it was lost. Around the same time, we created a music track called <strong>Edagudam</strong>, another milestone
        in our creative journey.
      </>
    ),
  },
  {
    when: "Years passed",
    text: "Years passed, filled with movie ideas and stories. Eventually, we decided to use our weekends to chase those dreams. That's how Suveetu began on Instagram, with fun and humorous reels and one simple intention: to make someone smile.",
  },
];

const VALUES = [
  { icon: Clapperboard, title: "Stories", description: "Every video starts with an idea. We turn ideas into moments worth watching." },
  { icon: Users, title: "People", description: "The personalities, friendships and creative minds behind every story." },
  { icon: Camera, title: "Creativity", description: "Experimenting, creating and finding new ways to entertain." },
  { icon: Heart, title: "Memories", description: "Capturing experiences that deserve to be remembered and shared." },
];

export default function About() {
  usePageTitle("About");
  const { videos, loading } = useYouTubeVideos();
  const [selected, setSelected] = useState(null);

  const [contactForm, setContactForm] = useState(INITIAL_CONTACT_FORM);
  const [contactStatus, setContactStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const featuredVideo = videos[0] || null;
  const latestVideos = videos.slice(0, 3);

  const handleContactChange = (event) => {
    const { name, value } = event.target;

    setContactForm((current) => ({ ...current, [name]: value }));

    if (contactStatus.message) {
      setContactStatus({ type: "", message: "" });
    }
  };

  const handleContactSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setContactStatus({ type: "", message: "" });

    try {
      const payload = {
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        enquiry_type: contactForm.enquiry_type,
        message: contactForm.message.trim(),
      };

      const result = await submitContactMessage(payload);

      setContactForm({ ...INITIAL_CONTACT_FORM });
      setContactStatus({
        type: "success",
        message:
          result?.message ||
          "Your message has been sent successfully. Thank you for reaching out!",
      });
    } catch (error) {
      console.error("Suveetu contact form submission failed:", error);
      setContactStatus({ type: "error", message: getContactError(error) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* 1. WHO WE ARE */}
      <section className="ab-hero" aria-labelledby="about-title">
        <div className="ab-hero-copy">
          <span className="eyebrow">Get to know us</span>
          <h1 id="about-title" className="display display-xl">
            More than videos. A world of <em>stories.</em>
          </h1>
          <p className="hero-lede">
            A creative space for entertainment, unexpected laughter, friendships and stories worth remembering.
          </p>
          <div className="hero-actions">
            <Link to="/explore" className="btn btn-primary">
              Explore Shorts <ArrowUpRight size={17} />
            </Link>
            <Link to="/cast" className="btn btn-quiet">Meet the cast</Link>
          </div>
        </div>

        <div className="ab-collage">
          <figure className="ab-collage-main">
            <img
              src="/assets/group_ghibili_image.webp"
              alt="Illustrated remembrance of the Suveetu friends"
              decoding="async"
            />
            <figcaption>A friendship, reimagined</figcaption>
          </figure>
          <figure className="ab-collage-small">
            <img
              src="/assets/suveetu_old_group_photo_2.webp"
              alt="Original group photo of the Suveetu friends"
              loading="lazy"
              decoding="async"
            />
            <figcaption>Where it all began</figcaption>
          </figure>
        </div>
      </section>

      {/* 2. WHAT SUVEETU REPRESENTS */}
      <section className="ab-journey" aria-labelledby="journey-title">
        <SectionHeading
          id="journey-title"
          eyebrow="What Suveetu represents"
          title={<>A friendship. <em>A family.</em> A dream that never faded.</>}
        />
        <ol className="ab-timeline">
          {JOURNEY.map((step, i) => (
            <Reveal as="li" className="ab-step" key={step.when} delay={i * 80}>
              <span className="ab-step-when">{step.when}</span>
              <p>{step.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* 3. APPROACH TO ORIGINAL CONTENT */}
      <QuoteBanner caption="How every Suveetu story starts">
        One simple intention: <em>to make someone smile.</em>
      </QuoteBanner>

      {/* Values */}
      <section className="ab-values" aria-labelledby="values-title">
        <SectionHeading id="values-title" eyebrow="What defines us" title={<>Four things. <em>One creative world.</em></>}>
          The things that inspire us to keep creating and bringing new stories to life.
        </SectionHeading>
        <ul className="ab-value-list">
          {VALUES.map((value, i) => {
            const Icon = value.icon;
            return (
              <Reveal as="li" className="ab-value" key={value.title} delay={i * 70}>
                <h3>{value.title}</h3>
                <p>{value.description}</p>
                <Icon className="ab-value-icon" size={24} aria-hidden="true" />
              </Reveal>
            );
          })}
        </ul>
      </section>

      {/* 4. CREATORS AND STORYTELLING */}
      <SplitStory
        reverse
        eyebrow="The people"
        title={<>Behind every story <em>are people.</em></>}
        media={
          featuredVideo?.thumbnail_url ? (
            <img src={featuredVideo.thumbnail_url} alt="A moment from Suveetu" loading="lazy" decoding="async" />
          ) : (
            <div className="ab-people-fallback" aria-hidden="true">SUVEETU</div>
          )
        }
        actions={
          <Link to="/cast" className="btn btn-primary">
            Get to know our cast <ArrowUpRight size={17} />
          </Link>
        }
      >
        The faces, personalities and creative minds who bring the Suveetu experience to life. Every person adds
        something unique to our world.
      </SplitStory>

      {/* 5. WHERE WE ARE HEADED */}
      <Reveal as="section" className="ab-vision" aria-labelledby="vision-title">
        <span className="eyebrow">What&rsquo;s next</span>
        <h2 id="vision-title" className="ab-vision-text">
          But this is only the beginning. Our bigger dream is to create films, tell meaningful stories and{" "}
          <em>entertain people in ways they will remember.</em>
        </h2>
      </Reveal>

      {/* 6. WHAT YOU CAN DISCOVER */}
      <section className="ab-discover" aria-labelledby="discover-title">
        <SectionHeading
          id="discover-title"
          eyebrow="What you can discover"
          title={<>Stories in <em>motion.</em></>}
          action={
            <Link to="/explore" className="text-link">
              Explore all Shorts <ArrowUpRight size={15} />
            </Link>
          }
        />
        {loading ? (
          <div className="ab-discover-grid"><VideoCardSkeleton count={3} /></div>
        ) : latestVideos.length > 0 ? (
          <div className="ab-discover-grid">
            {latestVideos.map((video) => (
              <VideoCard key={video.youtube_video_id || video.id} video={video} onSelect={setSelected} />
            ))}
          </div>
        ) : (
          <p className="ab-empty">New stories are coming soon.</p>
        )}
      </section>

      {/* 7. FINAL STATEMENT */}
      <Reveal as="section" className="ab-final">
        <span className="eyebrow">Your next story starts here</span>
        <h2 className="display display-lg">
          Be part of <em>the story.</em>
        </h2>
        <p className="hero-lede">Discover our creations, meet our people and follow the journey.</p>
        <div className="hero-actions">
          <Link to="/explore" className="btn btn-primary">
            Discover our creations <ArrowUpRight size={17} />
          </Link>
          <a href="#contact" className="btn btn-quiet">Get in touch</a>
        </div>
      </Reveal>

      {/* CONTACT */}
      <section id="contact" className="ab-contact" aria-labelledby="contact-title">
        <div className="ab-contact-copy">
          <span className="eyebrow">Let&rsquo;s connect</span>
          <h2 id="contact-title" className="display">
            Have a story <em>to share?</em>
          </h2>
          <p className="section-sub">
            Whether it&rsquo;s a collaboration, a business enquiry or simply something you&rsquo;d like to tell us,
            we&rsquo;d love to hear from you.
          </p>
          <span className="ab-contact-note">A message is where every good conversation begins.</span>
        </div>

      <form className="ab-form" onSubmit={handleContactSubmit}>
        <div className="ab-field">
          <label htmlFor="contact-name">Your name</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            placeholder="Enter your name"
            value={contactForm.name}
            onChange={handleContactChange}
            minLength={2}
            maxLength={100}
            autoComplete="name"
            required
          />
        </div>

        <div className="ab-field">
          <label htmlFor="contact-email">Email address</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={contactForm.email}
            onChange={handleContactChange}
            maxLength={254}
            autoComplete="email"
            required
          />
        </div>

        <div className="ab-field">
          <label htmlFor="contact-enquiry">What is this about?</label>
          <select
            id="contact-enquiry"
            name="enquiry_type"
            value={contactForm.enquiry_type}
            onChange={handleContactChange}
            required
          >
            <option value="General">General</option>
            <option value="Collaboration">Collaboration</option>
            <option value="Business">Business</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="ab-field">
          <label htmlFor="contact-message">Your message</label>
          <textarea
            id="contact-message"
            name="message"
            placeholder="Tell us a little about what you have in mind..."
            value={contactForm.message}
            onChange={handleContactChange}
            minLength={10}
            maxLength={5000}
            rows={5}
            required
          />
          <span className="ab-counter">
            {contactForm.message.length}/5000
          </span>
        </div>

        {contactStatus.message && (
          <div
            className={`ab-feedback is-${contactStatus.type}`}
            role="status"
            aria-live="polite"
          >
            {contactStatus.type === "success" ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{contactStatus.message}</span>
          </div>
        )}

        <button
          type="submit"
          className="ab-submit btn btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending..." : "Send your message"}
          <Send size={17} />
        </button>

        <p className="ab-privacy">
          Your details will only be used to respond to your enquiry.
        </p>
      </form>
      </section>

      {selected && <VideoModal video={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
