import useReveal from "../../hooks/useReveal";

// Full-width editorial statement. Pass the statement as children and wrap the
// words to highlight in <em>. `caption` is an optional small supporting line.
export default function QuoteBanner({ children, caption, align = "center", size = "lg" }) {
  const [ref, visible] = useReveal();
  return (
    <section ref={ref} className={`quote-banner is-${align} is-${size} reveal${visible ? " is-visible" : ""}`}>
      <span className="quote-mark" aria-hidden="true">“</span>
      <p className="quote-text">{children}</p>
      {caption ? <span className="quote-caption">{caption}</span> : null}
    </section>
  );
}
