import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

const API_URL = "https://multi-ai-comparator-api.onrender.com";

function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const [formData, setFormData] = useState({
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =========================================================
  // CHECK RESET TOKEN
  // =========================================================

  useEffect(() => {
    if (!token) {
      setError(
        "Password reset token is missing. Please request a new reset link."
      );
    }
  }, [token]);

  // =========================================================
  // INPUT CHANGE
  // =========================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  // =========================================================
  // RESET PASSWORD
  // =========================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const newPassword = formData.newPassword;
    const confirmPassword = formData.confirmPassword;

    if (!token) {
      setError(
        "Invalid password reset link. Please request a new one."
      );
      return;
    }

    if (!newPassword) {
      setError("Please enter your new password.");
      return;
    }

    if (newPassword.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (!confirmPassword) {
      setError("Please confirm your new password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            token: token,
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        }
      );

      let data = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok) {
        let message =
          "Unable to reset your password.";

        if (typeof data?.detail === "string") {
          message = data.detail;
        } else if (Array.isArray(data?.detail)) {
          message = data.detail
            .map(
              (item) =>
                item?.msg || "Validation error"
            )
            .join(", ");
        }

        throw new Error(message);
      }

      setSuccess(
        data?.message ||
          "Password reset successfully."
      );

      setFormData({
        newPassword: "",
        confirmPassword: "",
      });

      // Remove any previous login information.
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");

      // Redirect to login after success.
      setTimeout(() => {
        navigate("/login", {
          replace: true,
        });
      }, 2000);
    } catch (err) {
      console.error(
        "Reset password error:",
        err
      );

      if (err instanceof TypeError) {
        setError(
          "Cannot connect to the backend. Make sure FastAPI is running on port 8000."
        );
      } else {
        setError(
          err.message ||
            "Unable to reset password."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* LOGO */}

        <div style={styles.logo}>
          ✦
        </div>

        <h1 style={styles.title}>
          Reset password
        </h1>

        <p style={styles.subtitle}>
          Create a new password for your
          Multi AI Workspace account.
        </p>

        {/* ERROR */}

        {error && (
          <div style={styles.error}>
            <span>⚠</span>

            <span>
              {error}
            </span>
          </div>
        )}

        {/* SUCCESS */}

        {success && (
          <div style={styles.success}>
            <span>✓</span>

            <div>
              <strong>
                Password updated
              </strong>

              <p>
                {success}
              </p>

              <small>
                Redirecting to login...
              </small>
            </div>
          </div>
        )}

        {/* FORM */}

        {!success && (
          <form
            onSubmit={handleSubmit}
            style={styles.form}
          >

            {/* NEW PASSWORD */}

            <div style={styles.field}>
              <label
                htmlFor="newPassword"
                style={styles.label}
              >
                New password
              </label>

              <div style={styles.passwordWrapper}>
                <input
                  id="newPassword"
                  name="newPassword"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={formData.newPassword}
                  onChange={handleChange}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  disabled={loading || !token}
                  style={styles.passwordInput}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                  }
                  disabled={loading}
                  style={styles.showButton}
                >
                  {showPassword
                    ? "Hide"
                    : "Show"}
                </button>
              </div>

              <small style={styles.passwordHint}>
                Use at least 8 characters.
              </small>
            </div>

            {/* CONFIRM PASSWORD */}

            <div style={styles.field}>
              <label
                htmlFor="confirmPassword"
                style={styles.label}
              >
                Confirm new password
              </label>

              <div style={styles.passwordWrapper}>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={
                    formData.confirmPassword
                  }
                  onChange={handleChange}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  disabled={loading || !token}
                  style={styles.passwordInput}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }
                  disabled={loading}
                  style={styles.showButton}
                >
                  {showConfirmPassword
                    ? "Hide"
                    : "Show"}
                </button>
              </div>
            </div>

            {/* RESET BUTTON */}

            <button
              type="submit"
              disabled={
                loading ||
                !token
              }
              style={{
                ...styles.resetButton,

                opacity:
                  loading || !token
                    ? 0.6
                    : 1,

                cursor:
                  loading || !token
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {loading
                ? "Updating password..."
                : "Reset password"}
            </button>
          </form>
        )}

        {/* REQUEST NEW LINK */}

        {!token && (
          <div style={styles.requestAgain}>
            <Link
              to="/forgot-password"
              style={styles.primaryLink}
            >
              Request a new reset link
            </Link>
          </div>
        )}

        {/* BACK TO LOGIN */}

        <div style={styles.backSection}>
          <span>
            Remember your password?
          </span>

          <Link
            to="/login"
            style={styles.loginLink}
          >
            Back to login
          </Link>
        </div>

        {/* FOOTER */}

        <div style={styles.footer}>
          Multi AI Response Comparator
          <br />
          MCA Project
        </div>
      </div>
    </div>
  );
}


// ============================================================
// STYLES
// ============================================================

const styles = {
  page: {
    minHeight: "100vh",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    padding: "30px 20px",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },

  container: {
    width: "100%",
    maxWidth: "400px",

    textAlign: "center",
  },

  logo: {
    width: "48px",
    height: "48px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 20px",

    borderRadius: "14px",

    background: "#111111",
    color: "#ffffff",

    fontSize: "22px",
  },

  title: {
    margin: "0",

    color: "#202123",

    fontSize: "28px",
    fontWeight: "650",

    letterSpacing: "-0.03em",
  },

  subtitle: {
    margin: "9px 0 28px",

    color: "#777777",

    fontSize: "13px",
    lineHeight: "1.5",
  },

  error: {
    display: "flex",
    alignItems: "flex-start",

    gap: "8px",

    marginBottom: "18px",

    padding: "11px 13px",

    border: "1px solid #ead2d2",
    borderRadius: "9px",

    background: "#fff8f8",

    color: "#8c3e3e",

    fontSize: "12px",
    lineHeight: "1.5",

    textAlign: "left",
  },

  success: {
    display: "flex",
    alignItems: "flex-start",

    gap: "10px",

    marginBottom: "20px",

    padding: "13px",

    border: "1px solid #cfe8d8",
    borderRadius: "9px",

    background: "#f7fcf8",

    color: "#25633b",

    fontSize: "12px",
    lineHeight: "1.5",

    textAlign: "left",
  },

  form: {
    display: "flex",
    flexDirection: "column",

    gap: "18px",

    textAlign: "left",
  },

  field: {
    display: "flex",
    flexDirection: "column",

    gap: "7px",
  },

  label: {
    color: "#333333",

    fontSize: "12px",
    fontWeight: "600",
  },

  passwordWrapper: {
    width: "100%",

    position: "relative",

    display: "flex",
    alignItems: "center",
  },

  passwordInput: {
    width: "100%",
    height: "45px",

    padding: "0 65px 0 13px",

    border: "1px solid #dcdcdc",
    borderRadius: "9px",

    outline: "none",

    background: "#ffffff",

    color: "#222222",

    fontSize: "13px",

    boxSizing: "border-box",
  },

  showButton: {
    position: "absolute",

    right: "7px",

    padding: "6px 8px",

    border: "none",

    background: "transparent",

    color: "#666666",

    fontSize: "11px",
    fontWeight: "600",

    cursor: "pointer",
  },

  passwordHint: {
    color: "#999999",

    fontSize: "10px",
  },

  resetButton: {
    width: "100%",
    height: "45px",

    marginTop: "3px",

    border: "none",
    borderRadius: "9px",

    background: "#111111",

    color: "#ffffff",

    fontSize: "13px",
    fontWeight: "650",
  },

  requestAgain: {
    marginTop: "18px",
  },

  primaryLink: {
    color: "#111111",

    fontSize: "12px",
    fontWeight: "650",

    textDecoration: "none",
  },

  backSection: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    gap: "5px",

    marginTop: "22px",

    color: "#777777",

    fontSize: "12px",
  },

  loginLink: {
    color: "#111111",

    fontWeight: "650",

    textDecoration: "none",
  },

  footer: {
    marginTop: "45px",

    color: "#aaaaaa",

    fontSize: "10px",
    lineHeight: "1.6",
  },
};


export default ResetPassword;