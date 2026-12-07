import { ArrowUpRight } from "lucide-react";

// One cast member: portrait, name and designation straight from the Cast API.
// Hovering (or focusing the link) reveals the Instagram profile when one exists.
export default function CastCard({ member, compact = false }) {
  const initial = (member.name || "?").trim().charAt(0).toUpperCase();
  return (
    <article className={`cast-card${compact ? " is-compact" : ""}`}>
      <div className="cast-card-photo">
        <span className="cast-card-initial" aria-hidden="true">{initial}</span>
        {member.portrait_url ? (
          <img
            src={member.portrait_url}
            alt={member.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        ) : null}
        <span className="cast-card-shade" aria-hidden="true" />
        {member.instagram_url ? (
          <a
            href={member.instagram_url}
            className="cast-card-link"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Visit ${member.name}'s Instagram`}
          >
            Instagram <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        ) : null}
      </div>
      <div className="cast-card-caption">
        <h3>{member.name}</h3>
        {member.designation ? <span>{member.designation}</span> : null}
      </div>
    </article>
  );
}
