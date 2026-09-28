import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";


const API_URL =
  "https://multi-ai-comparator-api.onrender.com";


function VerifyEmail() {
  const [searchParams] =
    useSearchParams();

  const [status, setStatus] =
    useState("verifying");

  const [message, setMessage] =
    useState(
      "Please wait while we verify your email address."
    );


  // =========================================================
  // VERIFY EMAIL
  // =========================================================

  useEffect(() => {
    const token =
      searchParams.get("token");


    // =======================================================
    // TOKEN MISSING
    // =======================================================

    if (!token) {
      setStatus("error");

      setMessage(
        "Verification token is missing. Please open the verification link sent to your email."
      );

      return;
    }


    // =======================================================
    // VERIFY
    // =======================================================

    const verifyEmail =
      async () => {

        try {
          setStatus("verifying");

          setMessage(
            "Please wait while we verify your email address."
          );


          const response =
            await fetch(
              `${API_URL}/auth/verify-email?token=${encodeURIComponent(
                token
              )}`,
              {
                method: "GET",

                headers: {
                  Accept:
                    "application/json",
                },
              }
            );


          let data = {};


          try {
            data =
              await response.json();
          } catch {
            data = {};
          }


          // =================================================
          // SUCCESS
          // =================================================

          if (response.ok) {
            setStatus("success");

            setMessage(
              data.message ||
                "Your email has been verified successfully. You can now sign in."
            );

            return;
          }


          // =================================================
          // GET ERROR MESSAGE
          // =================================================

          let errorMessage =
            "Unable to verify your email address.";


          if (
            typeof data?.detail ===
            "string"
          ) {
            errorMessage =
              data.detail;
          } else if (
            data?.detail &&
            typeof data.detail ===
              "object"
          ) {
            errorMessage =
              data.detail.message ||
              errorMessage;
          } else if (
            typeof data?.message ===
            "string"
          ) {
            errorMessage =
              data.message;
          }


          // =================================================
          // TOKEN ALREADY USED / EXPIRED
          // =================================================

          if (
            response.status === 400
          ) {
            setStatus(
              "already_used"
            );

            setMessage(
              errorMessage
            );

            return;
          }


          // =================================================
          // OTHER ERROR
          // =================================================

          throw new Error(
            errorMessage
          );

        } catch (error) {
          console.error(
            "Verify email error:",
            error
          );


          setStatus("error");

          setMessage(
            error?.message ||
              "Unable to connect to the server."
          );
        }
      };


    verifyEmail();

  }, [searchParams]);


  // =========================================================
  // UI
  // =========================================================

  return (
    <div style={styles.page}>

      <div style={styles.card}>

        {/* LOGO */}

        <div style={styles.logo}>
          AI
        </div>


        {/* ===================================================
            VERIFYING
        ==================================================== */}

        {status ===
          "verifying" && (
          <>

            <div
              className="verify-loader"
              style={styles.loader}
            />


            <h1 style={styles.heading}>
              Verifying your email
            </h1>


            <p style={styles.subtitle}>
              {message}
            </p>


            <p style={styles.helpText}>
              Please wait a moment.
            </p>

          </>
        )}


        {/* ===================================================
            SUCCESS
        ==================================================== */}

        {status ===
          "success" && (
          <>

            <div
              style={
                styles.successIcon
              }
            >
              ✓
            </div>


            <h1 style={styles.heading}>
              Email verified
            </h1>


            <p style={styles.subtitle}>
              {message}
            </p>


            <div
              style={
                styles.successBox
              }
            >
              Your account is ready.
              You can now sign in using
              your email and password.
            </div>


            <Link
              to="/login"
              style={
                styles.primaryButton
              }
            >
              Continue to Login
            </Link>

          </>
        )}


        {/* ===================================================
            TOKEN ALREADY USED / EXPIRED
        ==================================================== */}

        {status ===
          "already_used" && (
          <>

            <div
              style={
                styles.warningIcon
              }
            >
              ✓
            </div>


            <h1 style={styles.heading}>
              Check your account
            </h1>


            <p style={styles.subtitle}>
              This verification link is
              no longer active.
            </p>


            <div
              style={
                styles.infoBox
              }
            >

              <strong>
                Your email may already
                be verified.
              </strong>


              <p
                style={
                  styles.infoText
                }
              >
                If you already clicked
                this link once, try
                signing in. If login
                says your email is not
                verified, request a new
                verification email.
              </p>

            </div>


            <Link
              to="/login"
              style={
                styles.primaryButton
              }
            >
              Continue to Login
            </Link>

          </>
        )}


        {/* ===================================================
            ERROR
        ==================================================== */}

        {status ===
          "error" && (
          <>

            <div
              style={
                styles.errorIcon
              }
            >
              !
            </div>


            <h1 style={styles.heading}>
              Verification failed
            </h1>


            <p style={styles.subtitle}>
              {message}
            </p>


            <button
              type="button"

              onClick={() =>
                window.location.reload()
              }

              style={
                styles.button
              }
            >
              Try Again
            </button>


            <Link
              to="/login"
              style={
                styles.backLink
              }
            >
              Back to Login
            </Link>

          </>
        )}

      </div>


      {/* LOADER CSS */}

      <style>
        {`
          @keyframes verifySpin {
            0% {
              transform: rotate(0deg);
            }

            100% {
              transform: rotate(360deg);
            }
          }

          .verify-loader {
            animation:
              verifySpin
              0.8s
              linear
              infinite;
          }
        `}
      </style>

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

    padding: "24px",

    boxSizing: "border-box",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },


  card: {
    width: "100%",
    maxWidth: "410px",

    textAlign: "center",
  },


  logo: {
    width: "48px",
    height: "48px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 25px",

    borderRadius: "13px",

    background: "#111111",

    color: "#ffffff",

    fontSize: "14px",
    fontWeight: "700",
  },


  heading: {
    margin: "0 0 10px",

    color: "#202123",

    fontSize: "25px",

    fontWeight: "650",
  },


  subtitle: {
    margin: "0 auto 22px",

    color: "#777777",

    fontSize: "13px",

    lineHeight: "1.65",
  },


  helpText: {
    marginTop: "16px",

    color: "#999999",

    fontSize: "11px",
  },


  loader: {
    width: "38px",
    height: "38px",

    margin: "0 auto 22px",

    border:
      "3px solid #eeeeee",

    borderTopColor:
      "#111111",

    borderRadius: "50%",
  },


  successIcon: {
    width: "54px",
    height: "54px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 22px",

    borderRadius: "50%",

    background: "#edf9f2",

    color: "#16794a",

    fontSize: "25px",

    fontWeight: "700",
  },


  warningIcon: {
    width: "54px",
    height: "54px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 22px",

    borderRadius: "50%",

    background: "#f3f7f4",

    color: "#16794a",

    fontSize: "23px",

    fontWeight: "700",
  },


  errorIcon: {
    width: "54px",
    height: "54px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 22px",

    borderRadius: "50%",

    background: "#fff1f1",

    color: "#b42318",

    fontSize: "24px",

    fontWeight: "700",
  },


  successBox: {
    marginBottom: "20px",

    padding: "12px 14px",

    border:
      "1px solid #ccebd9",

    borderRadius: "9px",

    background: "#edf9f2",

    color: "#16794a",

    fontSize: "12px",

    lineHeight: "1.6",
  },


  infoBox: {
    marginBottom: "20px",

    padding: "13px",

    border:
      "1px solid #e4e4e4",

    borderRadius: "9px",

    background: "#fafafa",

    color: "#333333",

    textAlign: "left",

    fontSize: "12px",
  },


  infoText: {
    margin: "7px 0 0",

    color: "#777777",

    fontSize: "11px",

    lineHeight: "1.6",
  },


  primaryButton: {
    width: "100%",

    display: "block",

    boxSizing: "border-box",

    padding: "12px 18px",

    borderRadius: "9px",

    background: "#111111",

    color: "#ffffff",

    textDecoration: "none",

    fontSize: "13px",

    fontWeight: "600",
  },


  button: {
    width: "100%",

    padding: "12px",

    border: "none",

    borderRadius: "9px",

    background: "#111111",

    color: "#ffffff",

    cursor: "pointer",

    fontSize: "13px",

    fontWeight: "600",
  },


  backLink: {
    display: "inline-block",

    marginTop: "17px",

    color: "#555555",

    textDecoration: "none",

    fontSize: "12px",
  },
};


export default VerifyEmail;