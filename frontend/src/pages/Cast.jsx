import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import { getCastMembers } from "../services/api";
import { DESIGNATION_GROUPS, groupForDesignation } from "../config/castDesignations";

const ACTING = DESIGNATION_GROUPS[0].label;
import usePageTitle from "../hooks/usePageTitle";

import CastCard from "../components/CastCard";
import StateMessage from "../components/ui/StateMessage";
import Reveal from "../components/ui/Reveal";
import "../styles/pages/cast.css";

export default function Cast() {
  usePageTitle("Cast");
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCast() {
      try {
        const data = await getCastMembers();
        if (active) {
          setMembers(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch {
        if (active) setError("We couldn't load the Suveetu cast. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCast();
    return () => {
      active = false;
    };
  }, []);

  // Two collections, in the order the API gives the members: the people in
  // front of the camera, and everyone whose work happens behind it. With only
  // one collection the headings are left out.
  const collections = useMemo(() => {
    const front = members.filter((m) => groupForDesignation(m.designation).label === ACTING);
    const behind = members.filter((m) => groupForDesignation(m.designation).label !== ACTING);
    return [
      { key: "front", heading: "In front of the camera", intro: "The faces and voices that bring each character to life.", members: front },
      { key: "behind", heading: "Behind the camera", intro: "The vision, craft and care that turn an idea into a finished frame.", members: behind },
    ].filter((c) => c.members.length > 0);
  }, [members]);
  const showHeadings = collections.length > 1;

  return (
    <>
      <header className="ca-intro">
        <span className="eyebrow">The Suveetu cast</span>
        <h1 className="ca-title">
          Meet our <em>people.</em>
        </h1>
        <p className="ca-statement">
          Every character brings a different emotion. Every performance adds another layer to the story.
        </p>
        {!loading && !error && members.length > 0 ? (
          <p className="ca-count">
            <strong>{members.length}</strong> {members.length === 1 ? "face" : "faces"} behind the stories
          </p>
        ) : null}
      </header>

      {loading && (
        <div className="ca-grid" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <div className="cast-card is-skeleton" key={index}>
              <div className="cast-card-photo" />
              <div className="cast-card-caption"><span className="vcard-line" /><span className="vcard-line is-short" /></div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && <StateMessage tone="error" title="Something went wrong">{error}</StateMessage>}

      {!loading && !error && members.length === 0 && (
        <StateMessage title="Our cast is getting ready.">Meet the faces of Suveetu soon.</StateMessage>
      )}

      {!loading && !error && collections.map((group) => (
        <section className="ca-group" key={group.key} aria-label={showHeadings ? group.heading : "Suveetu cast members"}>
          {showHeadings ? (
            <Reveal className="ca-group-head">
              <div>
                <h2 className="display">{group.heading}</h2>
                <p>{group.intro}</p>
              </div>
            </Reveal>
          ) : null}
          <div className="ca-grid">
            {group.members.map((member, i) => (
              <Reveal key={member.id} delay={(i % 4) * 70}>
                <CastCard member={member} />
              </Reveal>
            ))}
          </div>
        </section>
      ))}

      {!loading && !error && members.length > 0 && (
        <Reveal as="section" className="ca-end">
          <h2 className="display">
            See them <em>in the stories.</em>
          </h2>
          <div className="hero-actions">
            <Link to="/explore" className="btn btn-primary">
              Watch the Shorts <ArrowUpRight size={17} />
            </Link>
            <Link to="/about" className="btn btn-quiet">Read our story</Link>
          </div>
        </Reveal>
      )}
    </>
  );
}
