import useReveal from "../../hooks/useReveal";

// Image-and-text storytelling layout. `media` is any node (an <img>, a frame);
// `reverse` swaps the sides on wide screens. Stacks on small screens.
export default function SplitStory({ eyebrow, title, children, media, actions, reverse = false }) {
  const [ref, visible] = useReveal();
  return (
    <section ref={ref} className={`split-story${reverse ? " is-reverse" : ""} reveal${visible ? " is-visible" : ""}`}>
      <div className="split-story-media">{media}</div>
      <div className="split-story-copy">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2 className="display">{title}</h2>
        {children ? <p className="section-sub">{children}</p> : null}
        {actions ? <div className="hero-actions">{actions}</div> : null}
      </div>
    </section>
  );
}
