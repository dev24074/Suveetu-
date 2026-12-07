import { ArrowUpRight } from "lucide-react";

// Portrait strip: slim slices that open to reveal name, role and Instagram.
// Data comes straight from the Cast API (portrait_url, name, designation,
// instagram_url), so nothing here is static.
export default function CastSlices({ members }) {
  return (
    <ul className="slices">
      {members.map((member) => (
        <li className="slice" key={member.id}>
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
          <div className="slice-info">
            <h3>{member.name}</h3>
            {member.designation ? <span>{member.designation}</span> : null}
            {member.instagram_url ? (
              <a
                href={member.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${member.name}'s Instagram`}
              >
                Instagram <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
