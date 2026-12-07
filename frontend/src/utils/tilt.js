// Pointer-driven depth tilt, written straight to CSS variables so hovering
// never triggers a React re-render. Mouse only; touch and reduced-motion skip it.
const MAX_DEG = 7;

export const tiltProps = {
  onPointerMove(e) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--tx", `${((0.5 - py) * 2 * MAX_DEG).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${((px - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  },
  onPointerLeave(e) {
    const el = e.currentTarget;
    ["--tx", "--ty", "--mx", "--my"].forEach((name) => el.style.removeProperty(name));
  },
};

// Layered parallax for CSS-3D clusters and portraits: exposes the pointer as
// --px / --py in the range -1..1 so each layer can move by its own depth.
export const parallaxProps = {
  onPointerMove(e) {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--px", (((e.clientX - rect.left) / rect.width - 0.5) * 2).toFixed(3));
    el.style.setProperty("--py", (((e.clientY - rect.top) / rect.height - 0.5) * 2).toFixed(3));
  },
  onPointerLeave(e) {
    e.currentTarget.style.removeProperty("--px");
    e.currentTarget.style.removeProperty("--py");
  },
};
