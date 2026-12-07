import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { ShieldCheck, Eye, EyeOff } from "lucide-react";
import { adminLogin } from "../services/api";
import usePageTitle from "../hooks/usePageTitle";
import "../styles/admin.css";

export default function AdminLogin() {
  usePageTitle("Admin sign in");
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await adminLogin({
        email: email.trim().toLowerCase(),
        password,
      });

      const destination =
        location.state?.from?.pathname || "/admin";

      navigate(destination, { replace: true });
    } catch (err) {
      const status = err?.response?.status;

      if (status === 401) {
        setError("Invalid email or password.");
      } else if (status === 403) {
        setError("Your admin account is inactive or access is denied.");
      } else {
        setError(
          err?.response?.data?.detail ||
          "Unable to sign in. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-icon">
          <ShieldCheck size={30} />
        </div>

        <h1>Admin portal</h1>
        <p className="auth-lede">Sign in to manage Suveetu.</p>

        <form onSubmit={handleLogin} className="auth-form">
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your admin email"
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">Password</label>

          <div className="auth-password">
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary auth-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <Link to="/" className="auth-back">
          Back to Suveetu
        </Link>
      </div>
    </div>
  );
}