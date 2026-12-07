import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, LayoutDashboard, LogOut, Menu, ShieldCheck, UserPlus, Users, Video, X } from "lucide-react";

import Admin from "./Admin";
import { getCurrentAdmin, adminLogout } from "../services/api";
import "../styles/admin.css";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "videos", label: "Videos", icon: Video },
  { id: "cast", label: "Cast", icon: Users },
  { id: "team", label: "Team", icon: UserPlus },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [section, setSection] = useState("overview");
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const loadAdmin = async () => {
      try {
        const response = await getCurrentAdmin();

        if (active) {
          setAdmin(response.data.admin);
        }
      } catch {
        if (active) {
          navigate("/admin/login", { replace: true });
        }
      }
    };

    loadAdmin();

    return () => {
      active = false;
    };
  }, [navigate]);

  // Mobile drawer: Esc closes, and the page behind does not scroll.
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setNavOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [navOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      await adminLogout();
      navigate("/admin/login", { replace: true });
    } catch (error) {
      console.error("Admin logout failed:", error);

      if (error?.response?.status === 401) {
        navigate("/admin/login", { replace: true });
      } else {
        setLogoutError("Unable to log out. Please try again.");
        setLoggingOut(false);
      }
    }
  };

  const choose = (id) => {
    setSection(id);
    setNavOpen(false);
  };

  return (
    <div className="ad-shell">
      <header className="ad-topbar">
        <div className="ad-brand">
          <ShieldCheck size={20} aria-hidden="true" />
          <span>Suveetu Admin</span>
        </div>
        <button type="button" className="ad-menu-btn" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavOpen(true)}>
          <Menu size={20} aria-hidden="true" />
        </button>
      </header>

      <div className={`ad-backdrop${navOpen ? " is-open" : ""}`} onClick={() => setNavOpen(false)} aria-hidden="true" />

      <aside className={`ad-side${navOpen ? " is-open" : ""}`} aria-label="Admin navigation">
        <div className="ad-side-head">
          <div className="ad-brand">
            <ShieldCheck size={22} aria-hidden="true" />
            <span>Suveetu Admin</span>
          </div>
          <button type="button" className="ad-menu-btn is-close" aria-label="Close menu" onClick={() => setNavOpen(false)}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="ad-nav" aria-label="Sections">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`ad-nav-item${section === id ? " is-active" : ""}`}
              aria-current={section === id ? "page" : undefined}
              onClick={() => choose(id)}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <div className="ad-side-foot">
          <Link to="/" className="ad-nav-item">
            <ArrowUpRight size={18} aria-hidden="true" />
            View public site
          </Link>

          <div className="ad-account">
            <strong>{admin?.email || "Loading..."}</strong>
            <span>{admin?.role || "Admin"}</span>
          </div>

          {logoutError && <p className="ad-side-error" role="alert">{logoutError}</p>}

          <button type="button" className="ad-logout" onClick={handleLogout} disabled={loggingOut}>
            <LogOut size={17} aria-hidden="true" />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </aside>

      <main className="ad-main" inert={navOpen}>
        <Admin section={section} />
      </main>
    </div>
  );
}
