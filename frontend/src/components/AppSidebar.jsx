import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Compass,
  Home,
  Info,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";

import useAIChat from "../hooks/useAIChat";
import { CHANNEL_URL } from "../config/social";
import "../styles/sidebar.css";
import suveetuLogo from "../assets/suveetu-logo.png";

const NAV = [
  { to: "/", label: "Home", icon: Home, match: (p) => p === "/" || p === "/home" },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/creators", label: "Creators", icon: Users },
  { to: "/cast", label: "Cast", icon: UserRound },
  { to: "/about", label: "About", icon: Info },
];

const isActive = (item, pathname) =>
  item.match ? item.match(pathname) : pathname === item.to || pathname.startsWith(`${item.to}/`);

// A label that stays in the DOM when the rail is collapsed (so screen readers
// still hear it) plus a visual tooltip that only the collapsed rail shows.
function ItemBody({ icon: Icon, label, children }) {
  return (
    <>
      <span className="sb-icon" aria-hidden="true">
        <Icon size={20} strokeWidth={1.75} />
      </span>
      <span className="sb-label">{label}</span>
      {children}
      <span className="sb-tip" aria-hidden="true">{label}</span>
    </>
  );
}

// Left navigation. Desktop: a rail that expands and collapses. Under 960px the
// same element becomes a slide-in drawer opened from a slim top bar.
export default function AppSidebar({ pathname, mobile, expanded, onToggle, drawerOpen, onOpenDrawer, onCloseDrawer }) {
  const { openPanel, unread } = useAIChat();
  const menuRef = useRef(null);
  const closeRef = useRef(null);
  const wasDrawerOpen = useRef(false);

  // Drawer: Escape closes, the page behind does not scroll, focus moves in
  // on open and returns to the menu button on close.
  useEffect(() => {
    if (!drawerOpen) {
      if (wasDrawerOpen.current) menuRef.current?.focus({ preventScroll: true });
      wasDrawerOpen.current = false;
      return undefined;
    }
    wasDrawerOpen.current = true;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === "Escape" && onCloseDrawer();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [drawerOpen, onCloseDrawer]);

  const aiActive = pathname === "/ai";

  return (
    <>
      <header className="topbar">
        <Link to="/" className="sb-brand" aria-label="Suveetu home">
          <img
  src={suveetuLogo}
  alt=""
  className="sb-logo"
/>
<span className="sb-word">suveetu</span>
        </Link>
        <button
          ref={menuRef}
          type="button"
          className="topbar-btn"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          aria-controls="app-sidebar"
          onClick={onOpenDrawer}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </header>

      <div className={`sb-backdrop${drawerOpen ? " is-open" : ""}`} onClick={onCloseDrawer} aria-hidden="true" />

      <aside
        id="app-sidebar"
        className={`sidebar${expanded ? " is-expanded" : ""}${drawerOpen ? " is-drawer-open" : ""}`}
        aria-label="Suveetu navigation"
        role={mobile && drawerOpen ? "dialog" : undefined}
        aria-modal={mobile && drawerOpen ? "true" : undefined}
        inert={mobile && !drawerOpen}
      >
        <div className="sb-head">
          <Link to="/" className="sb-brand" aria-label="Suveetu home" onClick={onCloseDrawer}>
            <span className="sb-mark" aria-hidden="true">s<i /></span>
            <span className="sb-word">suveetu<b>.</b></span>
          </Link>

          <button
            type="button"
            className="sb-toggle"
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            onClick={onToggle}
          >
            {expanded ? <PanelLeftClose size={16} aria-hidden="true" /> : <PanelLeftOpen size={16} aria-hidden="true" />}
          </button>

          <button ref={closeRef} type="button" className="sb-close" aria-label="Close menu" onClick={onCloseDrawer}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="sb-nav" aria-label="Main">
          {NAV.map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`sb-item${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={onCloseDrawer}
              >
                <ItemBody icon={item.icon} label={item.label} />
              </Link>
            );
          })}
        </nav>

        <div className="sb-foot">
          {aiActive ? (
            <Link to="/ai" className="sb-item sb-item-ai is-active" aria-current="page" onClick={onCloseDrawer}>
              <ItemBody icon={Sparkles} label="Suveetu AI" />
            </Link>
          ) : (
            <button
              type="button"
              className="sb-item sb-item-ai"
              aria-controls="aisb-panel"
              onClick={() => {
                onCloseDrawer();
                openPanel();
              }}
            >
              <ItemBody icon={Sparkles} label="Suveetu AI">
                {unread ? <span className="sb-dot" role="img" aria-label="New reply" /> : null}
              </ItemBody>
            </button>
          )}

          <a className="sb-item" href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
            <ItemBody icon={Play} label="Visit channel">
              <ArrowUpRight className="sb-ext" size={15} aria-hidden="true" />
              <span className="sr-only"> (opens YouTube in a new tab)</span>
            </ItemBody>
          </a>
        </div>
      </aside>
    </>
  );
}
