
import { Link } from "react-router-dom";
import { CHANNEL_URL, INSTAGRAM_URL } from "../config/social";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-intro">
          <p className="footer-tagline">Life looks better in frames.</p>
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            Subscribe on YouTube
          </a>
        </div>

        <nav className="footer-col" aria-label="Site">
          <p className="footer-heading">Site</p>
          <Link to="/">Home</Link>
          <Link to="/explore">Explore</Link>
          <Link to="/creators">Creators</Link>
          <Link to="/cast">Cast</Link>
          <Link to="/about">About</Link>
        </nav>

        <nav className="footer-col" aria-label="Connect">
          <p className="footer-heading">Connect</p>
          <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
            YouTube
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <Link to="/ai">Suveetu AI</Link>
          <Link to="/about#contact">Get in touch</Link>
        </nav>
      </div>

      <p className="footer-mark" aria-hidden="true">
        suveetu<span>.</span>
      </p>

      <div className="footer-bottom">
        <p>Made with feeling. © {new Date().getFullYear()} Suveetu.</p>
      </div>
    </footer>
  );
}
