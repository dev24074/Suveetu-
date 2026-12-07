// Standard heading block for a page section: small eyebrow, display title
// (wrap the highlighted words in <em>), optional supporting line and action.
export default function SectionHeading({ id, eyebrow, title, children, action, as: Tag = "h2" }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <Tag id={id} className="display">{title}</Tag>
        {children ? <p className="section-sub">{children}</p> : null}
      </div>
      {action ? <div className="section-heading-action">{action}</div> : null}
    </div>
  );
}
