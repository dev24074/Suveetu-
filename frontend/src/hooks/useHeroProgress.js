import { useEffect, useRef } from "react";

// Tracks how far the visitor has travelled through the tall hero (0..1).
// Returns a ref (read by the 3D camera) and writes --hero-p on the section for CSS fades.
export default function useHeroProgress(sectionRef, enabled) {
  const progress = useRef(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    let raf = 0;

    const update = () => {
      raf = 0;
      const range = el.offsetHeight - window.innerHeight;
      const p = enabled && range > 0 ? Math.min(Math.max(-el.getBoundingClientRect().top / range, 0), 1) : 0;
      progress.current = p;
      el.style.setProperty("--hero-p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sectionRef, enabled]);

  return progress;
}
