import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getCurrentAdmin } from "../services/api";

export default function AdminProtectedRoute({ children }) {
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let checking = false;

    const checkAdminSession = async () => {
      if (checking) return;

      checking = true;

      try {
        await getCurrentAdmin();

        if (isMounted) {
          setIsAuthenticated(true);
        }
      } catch {
        if (isMounted) {
          setIsAuthenticated(false);
        }
      } finally {
        checking = false;

        if (isMounted) {
          setLoading(false);
        }
      }
    };

    // Initial authentication check
    checkAdminSession();

    // Recheck every 60 seconds
    const interval = window.setInterval(() => {
      checkAdminSession();
    }, 60 * 1000);

    // Check again when the browser tab becomes active
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkAdminSession();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      isMounted = false;
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  if (loading) {
    return (
      <div className="admin-auth-loading">
        Verifying admin session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}