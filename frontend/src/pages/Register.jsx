import { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
} from "react-router-dom";


const API_URL =
  "https://multi-ai-comparator-api.onrender.com";


function Register() {
  const navigate =
    useNavigate();


  const [name, setName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");


  const [
    showPassword,
    setShowPassword,
  ] = useState(false);


  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");


  // =========================================================
  // ALREADY LOGGED IN
  // =========================================================

  useEffect(() => {
    const token =
      localStorage.getItem(
        "access_token"
      );


    if (token) {
      navigate("/", {
        replace: true,
      });
    }

  }, [navigate]);


  // =========================================================
  // REGISTER
  // =========================================================

  const handleSubmit =
    async (event) => {

      event.preventDefault();

      setError("");
      setSuccess("");


      const cleanName =
        name.trim();

      const cleanEmail =
        email.trim();


      if (cleanName.length < 2) {
        setError(
          "Please enter your full name."
        );

        return;
      }


      if (!cleanEmail) {
        setError(
          "Please enter your email address."
        );

        return;
      }


      if (password.length < 8) {
        setError(
          "Password must contain at least 8 characters."
        );

        return;
      }


      if (
        password !==
        confirmPassword
      ) {
        setError(
          "Passwords do not match."
        );

        return;
      }


      try {
        setLoading(true);


        const response =
          await fetch(
            `${API_URL}/auth/register`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify({
                name: cleanName,
                email: cleanEmail,
                password: password,
              }),
            }
          );


        let data = {};

        try {
          data =
            await response.json();
        } catch {
          data = {};
        }


        if (!response.ok) {
          throw new Error(
            data.detail ||
              data.message ||
              "Registration failed."
          );
        }


        setSuccess(
          "Account created successfully. You can now sign in."
        );


        // ===================================================
        // REDIRECT TO LOGIN
        // ===================================================

        setTimeout(() => {
          navigate(
            "/login",
            {
              replace: true,
            }
          );
        }, 1200);

      } catch (err) {
        console.error(
          "Registration error:",
          err
        );


        setError(
          err.message ||
            "Unable to connect to the server."
        );

      } finally {
        setLoading(false);
      }
    };


  // =========================================================
  // GOOGLE REGISTER / LOGIN
  //
  // OAuth automatically creates the user if they do not
  // already exist.
  // =========================================================

  const handleGoogleAuth = () => {
    setError("");

    window.location.href =
      `${API_URL}/auth/google`;
  };


  // =========================================================
  // GITHUB REGISTER / LOGIN
  // =========================================================

  const handleGitHubAuth = () => {
    setError("");

    window.location.href =
      `${API_URL}/auth/github`;
  };


  // =========================================================
  // UI
  // =========================================================

  return (
    <div style={styles.page}>

      <div style={styles.card}>

        <div style={styles.logo}>
          AI
        </div>


        <h1 style={styles.heading}>
          Create account
        </h1>


        <p style={styles.subtitle}>
          Create your account to start
          using the AI workspace.
        </p>


        {/* ===================================================
            REGISTRATION FORM
        ==================================================== */}

        <form
          onSubmit={handleSubmit}
          style={styles.form}
        >

          {/* NAME */}

          <div style={styles.formGroup}>

            <label
              htmlFor="register-name"
              style={styles.label}
            >
              Full Name
            </label>

            <input
              id="register-name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(
                  event.target.value
                )
              }
              placeholder="Your name"
              autoComplete="name"
              disabled={loading}
              style={styles.input}
              required
            />

          </div>


          {/* EMAIL */}

          <div style={styles.formGroup}>

            <label
              htmlFor="register-email"
              style={styles.label}
            >
              Email Address
            </label>

            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value
                )
              }
              placeholder="you@example.com"
              autoComplete="email"
              disabled={loading}
              style={styles.input}
              required
            />

          </div>


          {/* PASSWORD */}

          <div style={styles.formGroup}>

            <label
              htmlFor="register-password"
              style={styles.label}
            >
              Password
            </label>


            <div style={styles.passwordWrapper}>

              <input
                id="register-password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                placeholder="Create a password"
                autoComplete="new-password"
                disabled={loading}
                style={styles.passwordInput}
                required
              />


              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (current) =>
                      !current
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


            <small style={styles.hint}>
              Use at least 8 characters with
              uppercase, lowercase, number and
              special character.
            </small>

          </div>


          {/* CONFIRM PASSWORD */}

          <div style={styles.formGroup}>

            <label
              htmlFor="confirm-password"
              style={styles.label}
            >
              Confirm Password
            </label>

            <input
              id="confirm-password"
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(
                  event.target.value
                )
              }
              placeholder="Enter password again"
              autoComplete="new-password"
              disabled={loading}
              style={styles.input}
              required
            />

          </div>


          {/* ERROR */}

          {error && (
            <div
              style={styles.errorBox}
              role="alert"
            >
              {error}
            </div>
          )}


          {/* SUCCESS */}

          {success && (
            <div
              style={styles.successBox}
              role="status"
            >
              {success}
            </div>
          )}


          {/* CREATE */}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...styles.primaryButton,

              opacity:
                loading
                  ? 0.65
                  : 1,

              cursor:
                loading
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            {loading
              ? "Creating account..."
              : "Create account"}
          </button>

        </form>


        {/* ===================================================
            DIVIDER
        ==================================================== */}

        <div style={styles.divider}>

          <div style={styles.dividerLine} />

          <span style={styles.dividerText}>
            or continue with
          </span>

          <div style={styles.dividerLine} />

        </div>


        {/* ===================================================
            GOOGLE
        ==================================================== */}

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={loading}
          style={styles.oauthButton}
        >

          <span style={styles.googleIcon}>
            G
          </span>

          <span>
            Continue with Google
          </span>

        </button>


        {/* ===================================================
            GITHUB
        ==================================================== */}

        <button
          type="button"
          onClick={handleGitHubAuth}
          disabled={loading}
          style={styles.oauthButton}
        >

          <span style={styles.githubIcon}>
            GH
          </span>

          <span>
            Continue with GitHub
          </span>

        </button>


        {/* ===================================================
            LOGIN
        ==================================================== */}

        <div style={styles.footer}>

          Already have an account?{" "}

          <Link
            to="/login"
            style={styles.link}
          >
            Sign in
          </Link>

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
    width: "100%",
    minHeight: "100vh",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    padding: "30px 20px",

    boxSizing: "border-box",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },

  card: {
    width: "100%",
    maxWidth: "400px",
  },

  logo: {
    width: "46px",
    height: "46px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 22px",

    borderRadius: "13px",

    background: "#111111",
    color: "#ffffff",

    fontSize: "14px",
    fontWeight: "700",
  },

  heading: {
    margin: "0",

    textAlign: "center",

    color: "#202123",

    fontSize: "27px",
    fontWeight: "650",
  },

  subtitle: {
    margin: "8px 0 27px",

    textAlign: "center",

    color: "#777777",

    fontSize: "13px",
    lineHeight: "1.5",
  },

  form: {
    display: "flex",
    flexDirection: "column",

    gap: "16px",
  },

  formGroup: {
    display: "flex",
    flexDirection: "column",

    gap: "7px",
  },

  label: {
    color: "#333333",

    fontSize: "12px",
    fontWeight: "600",
  },

  input: {
    width: "100%",

    padding: "12px 13px",

    boxSizing: "border-box",

    border: "1px solid #dddddd",
    borderRadius: "9px",

    outline: "none",

    background: "#ffffff",

    color: "#222222",

    fontSize: "13px",
  },

  passwordWrapper: {
    display: "flex",
    alignItems: "center",

    border: "1px solid #dddddd",
    borderRadius: "9px",

    overflow: "hidden",

    background: "#ffffff",
  },

  passwordInput: {
    width: "100%",

    padding: "12px 13px",

    border: "none",
    outline: "none",

    background: "transparent",

    fontSize: "13px",
  },

  showButton: {
    padding: "0 13px",

    border: "none",

    background: "transparent",

    color: "#555555",

    cursor: "pointer",

    fontSize: "11px",
    fontWeight: "600",
  },

  hint: {
    color: "#999999",

    fontSize: "10px",
    lineHeight: "1.5",
  },

  primaryButton: {
    width: "100%",

    padding: "12px 16px",

    border: "none",
    borderRadius: "9px",

    background: "#111111",
    color: "#ffffff",

    fontSize: "13px",
    fontWeight: "600",
  },

  divider: {
    display: "flex",
    alignItems: "center",

    gap: "12px",

    margin: "23px 0 16px",
  },

  dividerLine: {
    flex: 1,

    height: "1px",

    background: "#e7e7e7",
  },

  dividerText: {
    color: "#999999",

    fontSize: "11px",

    whiteSpace: "nowrap",
  },

  oauthButton: {
    width: "100%",

    minHeight: "44px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    gap: "10px",

    marginBottom: "10px",

    border: "1px solid #dddddd",
    borderRadius: "9px",

    background: "#ffffff",
    color: "#222222",

    cursor: "pointer",

    fontSize: "13px",
    fontWeight: "600",
  },

  googleIcon: {
    width: "21px",
    height: "21px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    border: "1px solid #dddddd",
    borderRadius: "50%",

    fontSize: "11px",
    fontWeight: "700",
  },

  githubIcon: {
    minWidth: "23px",
    height: "21px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    borderRadius: "5px",

    background: "#111111",
    color: "#ffffff",

    fontSize: "8px",
    fontWeight: "700",
  },

  errorBox: {
    padding: "10px 12px",

    borderRadius: "8px",

    background: "#fff1f1",
    color: "#b42318",

    fontSize: "12px",
    lineHeight: "1.5",
  },

  successBox: {
    padding: "10px 12px",

    borderRadius: "8px",

    background: "#edf9f2",
    color: "#16794a",

    fontSize: "12px",
    lineHeight: "1.5",
  },

  footer: {
    marginTop: "22px",

    textAlign: "center",

    color: "#777777",

    fontSize: "12px",
  },

  link: {
    color: "#111111",

    textDecoration: "none",

    fontWeight: "600",
  },
};


export default Register;