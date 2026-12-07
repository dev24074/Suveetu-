import { useState } from "react";
import { useLocation } from "react-router-dom";

// Background lighting behind every page: deep violet light, soft grain.
// On the homepage it can also carry a hero image. Drop a file at
// public/assets/hero-bg.webp (see ASSETS.md); if it is missing the CSS
// lighting still looks complete and the broken image hides itself.
export default function Atmosphere() {
  const { pathname } = useLocation();
  const home = pathname === "/" || pathname === "/home";
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <div className={`atmosphere${home ? " is-home" : ""}`} aria-hidden="true">
      {home && !heroFailed ? (
        <img
          className="atmosphere-img"
          src="/assets/hero-bg.webp"
          alt=""
          decoding="async"
          fetchPriority="high"
          onError={() => setHeroFailed(true)}
        />
      ) : null}
    </div>
  );
}
