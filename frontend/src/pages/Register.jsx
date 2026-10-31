
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import "./Auth.css";

const API_URL =
  "https://multi-ai-comparator-api.onrender.com";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (token) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "One number",
      valid: /\d/.test(password),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const isPasswordValid = passwordChecks.every(
    (check) => check.valid
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!isPasswordValid) {
      setError(
        "Please meet all password requirements before continuing."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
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
        const detail = data.detail || data.message;

        throw new Error(
          typeof detail === "string"
            ? detail
            : "Registration failed. Please try again."
        );
      }

      setSuccess(
        "Account created successfully. Redirecting you to sign in..."
      );

      window.setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = () => {
    setError("");
    window.location.href = `${API_URL}/auth/google`;
  };

  const handleGitHubAuth = () => {
    setError("");
    window.location.href = `${API_URL}/auth/github`;
  };

  const busy = loading;

  return (
    <div className="auth-page">
      {/* TOP NAVIGATION */}

      <header className="auth-topbar">
        <Link className="auth-brand" to="/">
          <span className="auth-brand-mark">
            <Sparkles size={19} />
          </span>

          <span className="auth-brand-copy">
            <span className="auth-brand-name">
              Multi AI
            </span>

            <span className="auth-brand-tagline">
              Compare. Discover. Create.
            </span>
          </span>
        </Link>

        <div className="auth-topbar-note">
          Already have an account?{" "}
          <Link to="/login">Sign in</Link>
        </div>
      </header>

      <main className="auth-layout">
        {/* LEFT SHOWCASE */}

        <section className="auth-showcase">
          <div className="auth-showcase-copy">
            <div className="auth-eyebrow">
              <Sparkles size={13} />
              Start your AI journey
            </div>

            <h2>
              Think bigger.
              <br />
              <span>Explore every answer.</span>
            </h2>

            <p className="auth-showcase-description">
              Create your account and discover a smarter
              way to compare multiple AI models, explore
              different perspectives, and improve your
              decisions.
            </p>

            {/* WORKSPACE PREVIEW */}

            <div className="auth-preview">
              <div className="auth-preview-head">
                <div className="auth-preview-title">
                  <Sparkles size={14} />
                  Multi AI Workspace
                </div>

                <span className="auth-preview-status">
                  Your journey starts here
                </span>
              </div>

              <div className="auth-preview-prompt">
                One workspace. Multiple AI models.
                More possibilities.
              </div>

              <div className="auth-model-row">
                <span className="auth-model-chip active">
                  Compare All
                </span>

                <span className="auth-model-chip">
                  Gemini
                </span>

                <span className="auth-model-chip">
                  DeepSeek
                </span>

                <span className="auth-model-chip">
                  OpenRouter
                </span>
              </div>
            </div>
          </div>

          <div className="auth-showcase-foot">
            <span>
              <ShieldCheck size={14} />
              Secure registration
            </span>

            <span>
              <CheckCircle2 size={14} />
              Your AI workspace
            </span>
          </div>
        </section>

        {/* RIGHT REGISTER FORM */}

        <section className="auth-form-side">
          <div className="auth-card">
            <div className="auth-mobile-brand">
              <span className="auth-brand-mark">
                <Sparkles size={19} />
              </span>
            </div>

            {/* HEADING */}

            <div className="auth-card-heading">
              <h1>Create your account</h1>

              <p>
                Join Multi AI and compare intelligent
                responses in one workspace.
              </p>
            </div>

            {/* REGISTRATION FORM */}

            <form
              className="auth-form"
              onSubmit={handleSubmit}
            >
              {/* FULL NAME */}

              <div className="auth-field">
                <label
                  className="auth-label"
                  htmlFor="register-name"
                >
                  Full name
                </label>

                <div className="auth-input-wrap">
                  <UserRound
                    className="auth-input-icon"
                    size={16}
                  />

                  <input
                    className="auth-input"
                    id="register-name"
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter your full name"
                    autoComplete="name"
                    disabled={busy}
                    required
                    minLength={2}
                  />
                </div>
              </div>

              {/* EMAIL */}

              <div className="auth-field">
                <label
                  className="auth-label"
                  htmlFor="register-email"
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
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={busy}
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}

              <div className="auth-field">
                <label
                  className="auth-label"
                  htmlFor="register-password"
                >
                  Password
                </label>

                <div className="auth-input-wrap">
                  <LockKeyhole
                    className="auth-input-icon"
                    size={16}
                  />

                  <input
                    className="auth-input"
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    disabled={busy}
                    required
                  />

                  <button
                    className="auth-input-action"
                    type="button"
                    onClick={() =>
                      setShowPassword((current) => !current)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    disabled={busy}
                  >
                    {showPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="auth-password-checks">
                    {passwordChecks.map((check) => (
                      <div
                        key={check.label}
                        className={
                          check.valid
                            ? "auth-password-check valid"
                            : "auth-password-check"
                        }
                      >
                        <CheckCircle2 size={14} />
                        <span>{check.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                {password.length === 0 && (
                  <p className="auth-field-hint">
                    Use at least 8 characters, including
                    uppercase, lowercase, a number, and
                    a special character.
                  </p>
                )}
              </div>

              {/* CONFIRM PASSWORD */}

              <div className="auth-field">
                <label
                  className="auth-label"
                  htmlFor="confirm-password"
                >
                  Confirm password
                </label>

                <div className="auth-input-wrap">
                  <ShieldCheck
                    className="auth-input-icon"
                    size={16}
                  />

                  <input
                    className="auth-input"
                    id="confirm-password"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Enter your password again"
                    autoComplete="new-password"
                    disabled={busy}
                    required
                  />

                  <button
                    className="auth-input-action"
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) => !current
                      )
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    disabled={busy}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>

                {confirmPassword.length > 0 && (
                  <p
                    className={
                      password === confirmPassword
                        ? "auth-match-hint valid"
                        : "auth-match-hint"
                    }
                  >
                    {password === confirmPassword
                      ? "Passwords match."
                      : "Passwords do not match."}
                  </p>
                )}
              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div
                  className="auth-message error"
                  role="alert"
                >
                  <AlertCircle
                    className="auth-message-icon"
                    size={16}
                  />
                  <span>{error}</span>
                </div>
              )}

              {/* SUCCESS MESSAGE */}

              {success && (
                <div
                  className="auth-message success"
                  role="status"
                >
                  <CheckCircle2
                    className="auth-message-icon"
                    size={16}
                  />
                  <span>{success}</span>
                </div>
              )}

              {/* CREATE ACCOUNT BUTTON */}

              <button
                className="auth-primary-button"
                type="submit"
                disabled={busy}
              >
                {loading ? (
                  "Creating your account..."
                ) : (
                  <>
                    Create account
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* SOCIAL LOGIN DIVIDER */}

            <div className="auth-divider">
              or sign up with
            </div>

            {/* SOCIAL AUTHENTICATION */}

            <div className="auth-social-stack">
              <button
                className="auth-social-button"
                type="button"
                onClick={handleGoogleAuth}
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
                onClick={handleGitHubAuth}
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

            {/* LOGIN LINK */}

            <div className="auth-footer">
              Already have an account?{" "}
              <Link to="/login">Sign in</Link>
            </div>

            <div className="auth-legal">
              Intelligent answers. Better decisions.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Register;
