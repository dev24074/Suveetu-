
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { acceptAdminInvitation } from "../services/api";
import usePageTitle from "../hooks/usePageTitle";
import "../styles/admin.css";

function AdminAcceptInvitation() {
  usePageTitle("Accept invitation");
  const navigate = useNavigate();

  const [token, setToken] = useState(
    () => new URLSearchParams(window.location.search).get("token") || ""
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Remove the token from the visible URL after reading it.
  useEffect(() => {
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid invitation link. Please check your email.");
      return;
    }

    if (password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (password.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await acceptAdminInvitation(token, password);

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
      setToken("");

    } catch (err) {
      const message =
        err.response?.data?.detail ||
        "Unable to accept invitation. Please try again.";

      setError(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">suveetu<b>.</b></div>

        {!success ? (
          <>
            <h1>Accept your invitation</h1>

            <p className="auth-lede">
              You've been invited to manage the Suveetu platform.
              Create your administrator password to get started.
            </p>

            {!token ? (
              <div className="auth-error" role="alert">
                Invalid invitation link. Please open the original
                invitation email and try again.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-form">
                <label htmlFor="invite-password">Create password</label>

                <input
                  id="invite-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="invite-confirm">Confirm password</label>

                <input
                  id="invite-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                />

                <p className="auth-hint">
                  Password must contain between 12 and 128 characters.
                </p>

                {error && (
                  <div className="auth-error" role="alert">
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn btn-primary auth-submit">
                  {loading
                    ? "Creating account..."
                    : "Create administrator account"}
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <div className="auth-success" aria-hidden="true">✓</div>

            <h1>Account created!</h1>

            <p className="auth-lede">
              Your Suveetu administrator account has been
              successfully created.
            </p>

            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="btn btn-primary auth-submit"
            >
              Go to Admin Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default AdminAcceptInvitation;
