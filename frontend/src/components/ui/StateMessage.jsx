// One shape for empty and error states. Errors are announced to screen readers.
export default function StateMessage({ title, children, tone = "empty", action }) {
  return (
    <div className={`state state-${tone}`} role={tone === "error" ? "alert" : undefined}>
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {action || null}
    </div>
  );
}
