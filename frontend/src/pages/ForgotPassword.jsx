
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import "./Auth.css";

const API_URL = "https://multi-ai-comparator-api.onrender.com";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email: cleanEmail }),
        }
      );

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        let errorMessage =
          "Unable to process your password reset request.";

        if (typeof data?.detail === "string") {
          errorMessage = data.detail;
        } else if (Array.isArray(data?.detail)) {
          errorMessage = data.detail
            .map((item) => item?.msg || "Validation error")
            .join(", ");
        } else if (data?.message) {
          errorMessage = data.message;
        }

        throw new Error(errorMessage);
      }

      setMessage(
        data.message ||
          "If an account exists for this email, password reset instructions have been sent."
      );

      setEmailSent(true);
    } catch (err) {
      console.error("Forgot password error:", err);

      if (err instanceof TypeError) {
        setError(
          "Unable to connect to the server. Please check your internet connection and try again."
        );
      } else {
        setError(
          err.message || "Unable to process your request."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAnotherEmail = () => {
    setEmail("");
    setMessage("");
    setError("");
    setEmailSent(false);
  };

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
          Remember your password?{" "}
          <Link to="/login">Sign in</Link>
        </div>
      </header>

      <main className="auth-layout">
        <section className="auth-showcase">
          <div className="auth-showcase-copy">
            <div className="auth-eyebrow">
              <ShieldCheck size={13} />
              Secure account recovery
            </div>

            <h2>
              Your workspace.
              <br />
              <span>Always within reach.</span>
            </h2>

            <p className="auth-showcase-description">
              Forgot your password? Recover access to your
              Multi AI workspace securely and get back to
              exploring different AI perspectives.
            </p>

            <div className="auth-preview">
              <div className="auth-preview-head">
                <div className="auth-preview-title">
                  <LockKeyhole size={14} />
                  Account Recovery
                </div>

                <span className="auth-preview-status">
                  Secure process
                </span>
              </div>

              <div className="auth-preview-prompt">
                Verify your email, reset your password,
                and return to your AI workspace.
              </div>

              <div className="auth-model-row">
                <span className="auth-model-chip active">
                  Email verification
                </span>

                <span className="auth-model-chip">
                  Password reset
                </span>
              </div>
            </div>
          </div>

          <div className="auth-showcase-foot">
            <span>
              <ShieldCheck size={14} />
              Secure recovery
            </span>

            <span>
              <CheckCircle2 size={14} />
              Account protection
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

            {!emailSent ? (
              <>
                <div className="auth-card-heading">
                  <h1>Forgot your password?</h1>
                  <p>
                    No worries. Enter your registered email
                    address and we'll help you reset your
                    password.
                  </p>
                </div>

                <form
                  className="auth-form"
                  onSubmit={handleSubmit}
                >
                  <div className="auth-field">
                    <label
                      className="auth-label"
                      htmlFor="forgot-email"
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
                        id="forgot-email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);

                          if (error) {
                            setError("");
                          }
                        }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        disabled={loading}
                        required
                      />
                    </div>

                    <p className="auth-field-hint">
                      Use the email address associated with
                      your Multi AI account.
                    </p>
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
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="auth-primary-button"
                    disabled={loading}
                  >
                    {loading ? (
                      "Sending reset instructions..."
                    ) : (
                      <>
                        Send reset link
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>

                <div className="auth-security-note">
                  <ShieldCheck size={16} />
                  <span>
                    Your account recovery request is handled
                    securely.
                  </span>
                </div>
              </>
            ) : (
              <div className="auth-reset-success">
                <div className="auth-success-icon">
                  <CheckCircle2 size={30} />
                </div>

                <div className="auth-card-heading">
                  <h1>Check your email</h1>
                  <p>
                    Password reset instructions have been
                    requested for:
                  </p>
                </div>

                <div className="auth-email-display">
                  <Mail size={17} />
                  <strong>
                    {email.trim().toLowerCase()}
                  </strong>
                </div>

                <div
                  className="auth-message success"
                  role="status"
                >
                  <CheckCircle2
                    className="auth-message-icon"
                    size={16}
                  />
                  <span>{message}</span>
                </div>

                <div className="auth-reset-instructions">
                  <h3>What to do next</h3>

                  <div className="auth-reset-step">
                    <span>1</span>
                    <p>Open your email inbox.</p>
                  </div>

                  <div className="auth-reset-step">
                    <span>2</span>
                    <p>
                      Look for the password reset email
                      from Multi AI.
                    </p>
                  </div>

                  <div className="auth-reset-step">
                    <span>3</span>
                    <p>
                      Follow the reset link and create
                      a new password.
                    </p>
                  </div>
                </div>

                <div className="auth-reset-expiry">
                  <Clock3 size={17} />
                  <span>
                    Use the reset link before it expires.
                    Check the email for its validity period.
                  </span>
                </div>

                <button
                  type="button"
                  className="auth-secondary-button"
                  onClick={handleAnotherEmail}
                >
                  Try another email address
                </button>
              </div>
            )}

            <div className="auth-footer auth-forgot-footer">
              <Link to="/login">
                <ArrowLeft size={14} />
                Back to sign in
              </Link>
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

export default ForgotPassword;
