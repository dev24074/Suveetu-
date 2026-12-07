import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AppSidebar from "./AppSidebar";
import Footer from "./Footer";
import Atmosphere from "./Atmosphere";
import AIChatProvider from "../context/AIChatProvider";
import AISidebar from "./ai/AISidebar";
import useMediaQuery from "../hooks/useMediaQuery";

const SIDEBAR_KEY = "suveetu.sidebar.v1";

function loadExpanded() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "expanded";
  } catch {
    return false;
  }
}

export default function Layout() {
  const { pathname, hash } = useLocation();
  const mobile = useMediaQuery("(max-width: 960px)");
  const [expanded, setExpanded] = useState(loadExpanded);
  // The drawer is "open" only for the page it was opened on, so navigating
  // closes it without needing an effect.
  const [drawerPath, setDrawerPath] = useState(null);
  const drawerOpen = mobile && drawerPath === pathname;

  // New page: back to the top, or to the section named in the URL hash.
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  const toggle = useCallback(() => {
    setExpanded((current) => {
      const next = !current;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? "expanded" : "collapsed");
      } catch {
        /* storage blocked: the preference just is not remembered */
      }
      return next;
    });
  }, []);
  const openDrawer = useCallback(() => setDrawerPath(pathname), [pathname]);
  const closeDrawer = useCallback(() => setDrawerPath(null), []);

  // The provider and the AI panel live here, above the routed page, so they
  // mount once and keep the conversation while the visitor moves around.
  return (
    <AIChatProvider>
      <div className={`site-shell${expanded ? " is-sb-expanded" : ""}`}>
        <a href="#main" className="skip-link">Skip to content</a>
        <AppSidebar
          pathname={pathname}
          mobile={mobile}
          expanded={expanded}
          onToggle={toggle}
          drawerOpen={drawerOpen}
          onOpenDrawer={openDrawer}
          onCloseDrawer={closeDrawer}
        />
        {/* While the mobile drawer is open the page behind it is inert. */}
        <div className="site-main" inert={drawerOpen}>
          <Atmosphere />
          <main id="main" key={pathname} className="page">
            <Outlet />
          </main>
          {/* The chat page fills the viewport, so it carries its own compact links. */}
          {pathname !== "/ai" && <Footer />}
        </div>
        <AISidebar />
      </div>
    </AIChatProvider>
  );
}
