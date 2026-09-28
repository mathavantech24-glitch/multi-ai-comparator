import { useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "https://multi-ai-comparator-api.onrender.com";


function ForgotPassword() {
  const [email, setEmail] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);


  // =========================================================
  // SUBMIT FORGOT PASSWORD
  // =========================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    const cleanEmail =
      email.trim().toLowerCase();


    // =======================================================
    // VALIDATION
    // =======================================================

    if (!cleanEmail) {
      setError(
        "Please enter your email address."
      );

      return;
    }


    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if (!emailPattern.test(cleanEmail)) {
      setError(
        "Please enter a valid email address."
      );

      return;
    }


    // =======================================================
    // API REQUEST
    // =======================================================

    try {
      setLoading(true);


      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            email: cleanEmail,
          }),
        }
      );


      let data = {};


      try {
        data = await response.json();
      } catch {
        data = {};
      }


      // =====================================================
      // ERROR RESPONSE
      // =====================================================

      if (!response.ok) {
        let errorMessage =
          "Unable to process forgot password request.";


        if (
          typeof data?.detail === "string"
        ) {
          errorMessage =
            data.detail;
        }

        else if (
          Array.isArray(data?.detail)
        ) {
          errorMessage =
            data.detail
              .map(
                (item) =>
                  item?.msg ||
                  "Validation error"
              )
              .join(", ");
        }

        else if (data?.message) {
          errorMessage =
            data.message;
        }


        throw new Error(
          errorMessage
        );
      }


      // =====================================================
      // SUCCESS
      // =====================================================

      setMessage(
        data.message ||
          (
            "Password reset link has been sent. " +
            "Please check your email."
          )
      );


      setEmailSent(true);


    } catch (err) {

      console.error(
        "Forgot password error:",
        err
      );


      if (err instanceof TypeError) {
        setError(
          "Cannot connect to the backend. " +
          "Make sure FastAPI is running on port 8000."
        );
      }

      else {
        setError(
          err.message ||
            "Unable to process your request."
        );
      }

    } finally {

      setLoading(false);

    }
  };


  // =========================================================
  // SEND TO ANOTHER EMAIL
  // =========================================================

  const handleAnotherEmail = () => {
    setEmail("");

    setMessage("");
    setError("");

    setEmailSent(false);
  };


  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div style={styles.page}>

      <div style={styles.container}>


        {/* ===================================================
            LOGO
        ==================================================== */}

        <div style={styles.logo}>
          ✦
        </div>


        {/* ===================================================
            NORMAL FORM VIEW
        ==================================================== */}

        {!emailSent && (
          <>

            <h1 style={styles.title}>
              Forgot password?
            </h1>


            <p style={styles.subtitle}>
              Enter your registered email address
              and we'll send you a secure password
              reset link.
            </p>


            {/* ===============================================
                ERROR
            ================================================ */}

            {error && (

              <div
                style={styles.error}
                role="alert"
              >

                <span style={styles.errorIcon}>
                  !
                </span>


                <div style={styles.messageContent}>

                  <strong>
                    Unable to continue
                  </strong>

                  <span>
                    {error}
                  </span>

                </div>

              </div>

            )}


            {/* ===============================================
                FORM
            ================================================ */}

            <form
              onSubmit={handleSubmit}
              style={styles.form}
            >

              <div style={styles.field}>

                <label
                  htmlFor="forgot-email"
                  style={styles.label}
                >
                  Email address
                </label>


                <div style={styles.inputWrapper}>

                  <span style={styles.emailIcon}>
                    @
                  </span>


                  <input
                    id="forgot-email"

                    type="email"

                    value={email}

                    onChange={(event) => {
                      setEmail(
                        event.target.value
                      );

                      if (error) {
                        setError("");
                      }
                    }}

                    placeholder="Enter your email"

                    autoComplete="email"

                    disabled={loading}

                    required

                    style={styles.input}
                  />

                </div>


                <small style={styles.fieldHint}>
                  Enter the email address associated
                  with your account.
                </small>

              </div>


              {/* =============================================
                  SEND BUTTON
              ============================================== */}

              <button
                type="submit"

                disabled={loading}

                style={{
                  ...styles.submitButton,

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
                  ? "Sending reset email..."
                  : "Send reset link"}

              </button>

            </form>

          </>
        )}


        {/* ===================================================
            EMAIL SENT VIEW
        ==================================================== */}

        {emailSent && (
          <div style={styles.sentSection}>

            <div style={styles.sentIcon}>
              ✓
            </div>


            <h1 style={styles.title}>
              Check your email
            </h1>


            <p style={styles.subtitle}>
              We've sent password reset
              instructions to
            </p>


            <div style={styles.emailDisplay}>
              {email}
            </div>


            {/* ===============================================
                SUCCESS MESSAGE
            ================================================ */}

            <div
              style={styles.success}
              role="status"
            >

              <span style={styles.successIcon}>
                ✓
              </span>


              <div style={styles.messageContent}>

                <strong>
                  Reset email sent
                </strong>

                <span>
                  {message}
                </span>

              </div>

            </div>


            {/* ===============================================
                INSTRUCTIONS
            ================================================ */}

            <div style={styles.instructions}>

              <div style={styles.instructionRow}>

                <div style={styles.stepNumber}>
                  1
                </div>

                <div style={styles.stepText}>
                  Open your email inbox.
                </div>

              </div>


              <div style={styles.instructionRow}>

                <div style={styles.stepNumber}>
                  2
                </div>

                <div style={styles.stepText}>
                  Find the password reset email
                  from Multi AI Workspace.
                </div>

              </div>


              <div style={styles.instructionRow}>

                <div style={styles.stepNumber}>
                  3
                </div>

                <div style={styles.stepText}>
                  Click the
                  <strong> Reset Password </strong>
                  button in the email.
                </div>

              </div>


              <div style={styles.instructionRow}>

                <div style={styles.stepNumber}>
                  4
                </div>

                <div style={styles.stepText}>
                  Create your new password.
                </div>

              </div>

            </div>


            {/* ===============================================
                EXPIRY INFORMATION
            ================================================ */}

            <div style={styles.expiryBox}>

              <span style={styles.clockIcon}>
                ◷
              </span>

              <div>
                <strong>
                  Link expires in 15 minutes
                </strong>

                <span>
                  For security, the password
                  reset link is temporary.
                </span>
              </div>

            </div>


            {/* ===============================================
                SPAM NOTICE
            ================================================ */}

            <p style={styles.spamText}>
              Didn't receive the email?
              Check your Spam, Junk or Promotions
              folder.
            </p>


            {/* ===============================================
                ANOTHER EMAIL
            ================================================ */}

            <button
              type="button"

              onClick={handleAnotherEmail}

              style={styles.secondaryButton}
            >
              Try another email address
            </button>

          </div>
        )}


        {/* ===================================================
            BACK TO LOGIN
        ==================================================== */}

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


        {/* ===================================================
            SECURITY
        ==================================================== */}

        <div style={styles.securityNote}>

          <span>
            🔒
          </span>

          <span>
            Secure password recovery
          </span>

        </div>


        {/* ===================================================
            FOOTER
        ==================================================== */}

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
    width: "100%",
    minHeight: "100vh",

    display: "flex",

    alignItems: "flex-start",
    justifyContent: "center",

    padding: "40px 20px 30px",

    overflowY: "auto",

    boxSizing: "border-box",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },


  container: {
    width: "100%",
    maxWidth: "400px",

    margin: "0 auto",

    paddingBottom: "25px",

    textAlign: "center",
  },


  // =========================================================
  // LOGO
  // =========================================================

  logo: {
    width: "48px",
    height: "48px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 18px",

    borderRadius: "14px",

    background: "#111111",

    color: "#ffffff",

    fontSize: "22px",

    boxShadow:
      "0 4px 12px rgba(0,0,0,0.08)",
  },


  // =========================================================
  // TEXT
  // =========================================================

  title: {
    margin: "0",

    color: "#202123",

    fontSize: "28px",
    fontWeight: "650",

    letterSpacing: "-0.03em",
  },


  subtitle: {
    maxWidth: "350px",

    margin: "9px auto 27px",

    color: "#777777",

    fontSize: "13px",

    lineHeight: "1.6",
  },


  // =========================================================
  // FORM
  // =========================================================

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


  inputWrapper: {
    position: "relative",

    width: "100%",

    display: "flex",

    alignItems: "center",
  },


  emailIcon: {
    position: "absolute",

    left: "14px",

    color: "#999999",

    fontSize: "14px",
    fontWeight: "600",

    pointerEvents: "none",
  },


  input: {
    width: "100%",
    height: "46px",

    padding: "0 14px 0 40px",

    border: "1px solid #dcdcdc",

    borderRadius: "9px",

    outline: "none",

    background: "#ffffff",

    color: "#222222",

    fontSize: "13px",

    boxSizing: "border-box",
  },


  fieldHint: {
    color: "#999999",

    fontSize: "10px",

    lineHeight: "1.5",
  },


  // =========================================================
  // PRIMARY BUTTON
  // =========================================================

  submitButton: {
    width: "100%",
    height: "45px",

    border: "none",

    borderRadius: "9px",

    background: "#111111",

    color: "#ffffff",

    fontSize: "13px",
    fontWeight: "650",
  },


  // =========================================================
  // ERROR
  // =========================================================

  error: {
    display: "flex",

    alignItems: "flex-start",

    gap: "10px",

    marginBottom: "18px",

    padding: "12px",

    border: "1px solid #ead2d2",

    borderRadius: "9px",

    background: "#fff8f8",

    color: "#8c3e3e",

    fontSize: "12px",

    lineHeight: "1.5",

    textAlign: "left",
  },


  errorIcon: {
    width: "20px",
    height: "20px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    flexShrink: 0,

    borderRadius: "50%",

    background: "#f7dddd",

    fontSize: "11px",
    fontWeight: "700",
  },


  // =========================================================
  // SUCCESS
  // =========================================================

  success: {
    display: "flex",

    alignItems: "flex-start",

    gap: "10px",

    marginTop: "20px",

    padding: "12px",

    border: "1px solid #cfe8d8",

    borderRadius: "9px",

    background: "#f7fcf8",

    color: "#25633b",

    fontSize: "12px",

    lineHeight: "1.5",

    textAlign: "left",
  },


  successIcon: {
    width: "20px",
    height: "20px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    flexShrink: 0,

    borderRadius: "50%",

    background: "#dff2e4",

    fontSize: "11px",
    fontWeight: "700",
  },


  messageContent: {
    display: "flex",

    flexDirection: "column",

    gap: "3px",
  },


  // =========================================================
  // EMAIL SENT
  // =========================================================

  sentSection: {
    width: "100%",

    textAlign: "center",
  },


  sentIcon: {
    width: "62px",
    height: "62px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 20px",

    borderRadius: "50%",

    background: "#e9f8ee",

    color: "#238447",

    fontSize: "27px",
    fontWeight: "700",
  },


  emailDisplay: {
    display: "inline-block",

    maxWidth: "100%",

    marginTop: "-15px",
    marginBottom: "5px",

    padding: "7px 12px",

    borderRadius: "7px",

    background: "#f3f3f3",

    color: "#333333",

    fontSize: "12px",
    fontWeight: "600",

    overflowWrap: "anywhere",
  },


  // =========================================================
  // INSTRUCTIONS
  // =========================================================

  instructions: {
    display: "flex",

    flexDirection: "column",

    gap: "13px",

    marginTop: "20px",

    padding: "16px",

    border: "1px solid #e6e6e6",

    borderRadius: "11px",

    background: "#fafafa",

    textAlign: "left",
  },


  instructionRow: {
    display: "flex",

    alignItems: "flex-start",

    gap: "10px",
  },


  stepNumber: {
    width: "23px",
    height: "23px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    flexShrink: 0,

    borderRadius: "50%",

    background: "#111111",

    color: "#ffffff",

    fontSize: "10px",
    fontWeight: "700",
  },


  stepText: {
    paddingTop: "3px",

    color: "#555555",

    fontSize: "11px",

    lineHeight: "1.5",
  },


  // =========================================================
  // EXPIRY
  // =========================================================

  expiryBox: {
    display: "flex",

    alignItems: "flex-start",

    gap: "9px",

    marginTop: "14px",

    padding: "11px",

    borderRadius: "9px",

    background: "#fff9ec",

    color: "#755b21",

    fontSize: "10px",

    lineHeight: "1.5",

    textAlign: "left",
  },


  clockIcon: {
    fontSize: "18px",

    flexShrink: 0,
  },


  spamText: {
    margin: "15px 0",

    color: "#888888",

    fontSize: "10px",

    lineHeight: "1.5",
  },


  // =========================================================
  // SECONDARY BUTTON
  // =========================================================

  secondaryButton: {
    width: "100%",

    padding: "11px",

    border: "1px solid #dddddd",

    borderRadius: "9px",

    background: "#ffffff",

    color: "#333333",

    fontSize: "11px",
    fontWeight: "600",

    cursor: "pointer",
  },


  // =========================================================
  // LOGIN
  // =========================================================

  backSection: {
    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    flexWrap: "wrap",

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


  // =========================================================
  // SECURITY
  // =========================================================

  securityNote: {
    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    gap: "5px",

    marginTop: "17px",

    color: "#999999",

    fontSize: "10px",
  },


  // =========================================================
  // FOOTER
  // =========================================================

  footer: {
    marginTop: "28px",

    paddingBottom: "10px",

    color: "#aaaaaa",

    fontSize: "10px",

    lineHeight: "1.6",
  },
};


export default ForgotPassword;