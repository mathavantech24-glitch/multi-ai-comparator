
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import "./Auth.css";

const API_URL =
  "https://multi-ai-comparator-api.onrender.com";

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (token) {
      let storedUser = null;

      try {
        storedUser = JSON.parse(
          localStorage.getItem("user") || "null"
        );
      } catch {
        storedUser = null;
      }

      navigate(
        storedUser?.role === "admin" ? "/admin" : "/",
        { replace: true }
      );

      return;
    }

    const oauthError = searchParams.get("oauth_error");

    if (!oauthError) return;

    const oauthMessages = {
      google_cancelled: "Google sign-in was cancelled.",
      google_failed: "Google sign-in failed. Please try again.",
      google_invalid_state:
        "Google authentication session expired. Please try again.",
      google_invalid_response:
        "Google returned an invalid authentication response.",
      github_cancelled: "GitHub sign-in was cancelled.",
      github_failed: "GitHub sign-in failed. Please try again.",
      github_invalid_state:
        "GitHub authentication session expired. Please try again.",
      github_invalid_response:
        "GitHub returned an invalid authentication response.",
      account_conflict:
        "An account with this email already uses another sign-in method.",
    };

    setError(
      oauthMessages[oauthError] ||
        "Social sign-in failed. Please try again."
    );
  }, [navigate, searchParams]);

  const createApiError = (data, fallbackMessage) => {
    if (data?.detail && typeof data.detail === "object") {
      const apiError = new Error(
        data.detail.message || fallbackMessage
      );

      apiError.code = data.detail.code || null;
      apiError.email = data.detail.email || null;

      return apiError;
    }

    if (typeof data?.detail === "string") {
      return new Error(data.detail);
    }

    if (typeof data?.message === "string") {
      return new Error(data.message);
    }

    return new Error(fallbackMessage);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setUnverifiedEmail("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw createApiError(data, "Login failed.");
      }

      if (!data.access_token) {
        throw new Error(
          "Authentication token was not returned by the server."
        );
      }

      localStorage.setItem("access_token", data.access_token);
      localStorage.removeItem("token");

      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
      } else {
        localStorage.removeItem("user");
      }

      setSuccess("Login successful.");

      const destination =
        data?.user?.role === "admin" ? "/admin" : "/";

      navigate(destination, { replace: true });
    } catch (err) {
      console.error("Login error:", err);

      if (err.code === "email_not_verified") {
        setUnverifiedEmail(err.email || cleanEmail);
      }

      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail) return;

    setError("");
    setSuccess("");

    try {
      setResendLoading(true);

      const response = await fetch(
        `${API_URL}/auth/resend-verification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: unverifiedEmail,
          }),
        }
      );

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw createApiError(
          data,
          "Unable to resend verification email."
        );
      }

      setSuccess(
        data.message ||
          "A new verification email has been sent. Please check your inbox."
      );
    } catch (err) {
      console.error("Resend verification error:", err);

      setError(
        err.message ||
          "Unable to resend verification email."
      );
    } finally {
      setResendLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError("");
    setSuccess("");
    window.location.href = `${API_URL}/auth/google`;
  };

  const handleGitHubLogin = () => {
    setError("");
    setSuccess("");
    window.location.href = `${API_URL}/auth/github`;
  };

  const busy = loading || resendLoading;

  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <Link className="auth-brand" to="/">
          <span className="auth-brand-mark">
            <Sparkles size={19} />
          </span>

          <span className="auth-brand-copy">
            <span className="auth-brand-name">Multi AI</span>
            <span className="auth-brand-tagline">
              Compare. Discover. Create.
            </span>
          </span>
        </Link>

        <div className="auth-topbar-note">
          New to Multi AI?{" "}
          <Link to="/register">Create account</Link>
        </div>
      </header>

      <main className="auth-layout">
        <section className="auth-showcase">
          <div className="auth-showcase-copy">
            <div className="auth-eyebrow">
              <Sparkles size={13} />
              Welcome to your AI workspace
            </div>

            <h2>
              One question.
              <br />
              <span>More possibilities.</span>
            </h2>

            <p className="auth-showcase-description">
              Compare responses from multiple AI models in one
              place. Get different perspectives and make more
              informed decisions.
            </p>

            <div className="auth-preview">
              <div className="auth-preview-head">
                <div className="auth-preview-title">
                  <Sparkles size={14} />
                  Multi AI Workspace
                </div>

                <span className="auth-preview-status">
                  Your workspace awaits
                </span>
              </div>

              <div className="auth-preview-prompt">
                Bring your ideas. Ask a question. Explore more
                than one answer.
              </div>

              <div className="auth-model-row">
                <span className="auth-model-chip active">
                  Compare All
                </span>
                <span className="auth-model-chip">Gemini</span>
                <span className="auth-model-chip">DeepSeek</span>
                <span className="auth-model-chip">OpenRouter</span>
              </div>
            </div>
          </div>

          <div className="auth-showcase-foot">
            <span>
              <ShieldCheck size={14} />
              Secure account access
            </span>

            <span>
              <CheckCircle2 size={14} />
              Your AI workspace
            </span>
          </div>
        </section>

        <section className="auth-form-side">
          <div className="auth-card">
            <div className="auth-mobile-brand">
              <span className="auth-brand-mark">
                <Sparkles size={19} />
              </span>
            </div>

            <div className="auth-card-heading">
              <h1>Welcome back</h1>
              <p>
                Sign in to continue to your Multi AI workspace.
              </p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label
                  className="auth-label"
                  htmlFor="login-email"
                >
                  Email address
                </label>

                <div className="auth-input-wrap">
                  <Mail
                    className="auth-input-icon"
                    size={16}
                  />

                  <input
                    className="auth-input"
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);

                      if (unverifiedEmail) {
                        setUnverifiedEmail("");
                      }
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={busy}
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-field-header">
                  <label
                    className="auth-label"
                    htmlFor="login-password"
                  >
                    Password
                  </label>

                  <Link
                    className="auth-inline-link"
                    to="/forgot-password"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div className="auth-input-wrap">
                  <LockKeyhole
                    className="auth-input-icon"
                    size={16}
                  />

                  <input
                    className="auth-input"
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={busy}
                    required
                  />

                  <button
                    className="auth-input-action"
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    disabled={busy}
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className="auth-message error"
                  role="alert"
                >
                  <AlertCircle
                    className="auth-message-icon"
                    size={16}
                  />
                  {error}
                </div>
              )}

              {success && (
                <div
                  className="auth-message success"
                  role="status"
                >
                  <CheckCircle2
                    className="auth-message-icon"
                    size={16}
                  />
                  {success}
                </div>
              )}

              {unverifiedEmail && (
                <div className="auth-verification">
                  <div className="auth-verification-title">
                    Email verification required
                  </div>

                  <p className="auth-verification-text">
                    Your account uses{" "}
                    <strong>{unverifiedEmail}</strong>.
                  </p>

                  <p className="auth-verification-text">
                    Check your inbox and spam folder for the
                    verification email.
                  </p>

                  <button
                    className="auth-resend-button"
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendLoading}
                  >
                    {resendLoading
                      ? "Sending..."
                      : "Resend verification email"}
                  </button>
                </div>
              )}

              <button
                className="auth-primary-button"
                type="submit"
                disabled={busy}
              >
                {loading ? (
                  "Signing in..."
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-divider">
              or continue with
            </div>

            <div className="auth-social-stack">
              <button
                className="auth-social-button"
                type="button"
                onClick={handleGoogleLogin}
                disabled={busy}
              >
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: 14,
                  }}
                >
                  G
                </span>
                Google
              </button>

              <button
                className="auth-social-button"
                type="button"
                onClick={handleGitHubLogin}
                disabled={busy}
              >
                <span
                  aria-hidden="true"
                  style={{
                    fontWeight: 800,
                    fontSize: 16,
                  }}
                >
                  ●
                </span>
                GitHub
              </button>
            </div>

            <div className="auth-footer">
              Don't have an account?{" "}
              <Link to="/register">Create account</Link>
            </div>

            <div className="auth-legal">
              Sign in to continue where your ideas left off.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Login;
