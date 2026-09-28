import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";


const API_URL =
  "https://multi-ai-comparator-api.onrender.com";


function Login() {
  const navigate =
    useNavigate();

  const [searchParams] =
    useSearchParams();


  // =========================================================
  // FORM STATE
  // =========================================================

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [
    showPassword,
    setShowPassword,
  ] = useState(false);


  // =========================================================
  // STATUS STATE
  // =========================================================

  const [loading, setLoading] =
    useState(false);

  const [
    resendLoading,
    setResendLoading,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [
    unverifiedEmail,
    setUnverifiedEmail,
  ] = useState("");


  // =========================================================
  // EXISTING LOGIN + OAUTH ERRORS
  // =========================================================

  useEffect(() => {
    const token =
      localStorage.getItem(
        "access_token"
      );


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


    const oauthError =
      searchParams.get(
        "oauth_error"
      );


    if (!oauthError) {
      return;
    }


    const oauthMessages = {
      google_cancelled:
        "Google sign-in was cancelled.",

      google_failed:
        "Google sign-in failed. Please try again.",

      google_invalid_state:
        "Google authentication session expired. Please try again.",

      google_invalid_response:
        "Google returned an invalid authentication response.",

      github_cancelled:
        "GitHub sign-in was cancelled.",

      github_failed:
        "GitHub sign-in failed. Please try again.",

      github_invalid_state:
        "GitHub authentication session expired. Please try again.",

      github_invalid_response:
        "GitHub returned an invalid authentication response.",

      account_conflict:
        "An account with this email already uses another sign-in method.",
    };


    setError(
      oauthMessages[
        oauthError
      ] ||
        "Social sign-in failed. Please try again."
    );

  }, [
    navigate,
    searchParams,
  ]);


  // =========================================================
  // EXTRACT BACKEND ERROR
  // =========================================================

  const createApiError = (
    data,
    fallbackMessage
  ) => {

    // Backend structured error:
    //
    // {
    //   "detail": {
    //      "code": "email_not_verified",
    //      "message": "...",
    //      "email": "..."
    //   }
    // }

    if (
      data?.detail &&
      typeof data.detail ===
        "object"
    ) {

      const apiError =
        new Error(
          data.detail.message ||
            fallbackMessage
        );


      apiError.code =
        data.detail.code || null;


      apiError.email =
        data.detail.email || null;


      return apiError;
    }


    // Normal FastAPI string error

    if (
      typeof data?.detail ===
      "string"
    ) {

      return new Error(
        data.detail
      );

    }


    // Other backend message

    if (
      typeof data?.message ===
      "string"
    ) {

      return new Error(
        data.message
      );

    }


    return new Error(
      fallbackMessage
    );
  };


  // =========================================================
  // NORMAL EMAIL/PASSWORD LOGIN
  // =========================================================

  const handleSubmit =
    async (event) => {

      event.preventDefault();


      setError("");
      setSuccess("");
      setUnverifiedEmail("");


      const cleanEmail =
        email
          .trim()
          .toLowerCase();


      // =====================================================
      // BASIC VALIDATION
      // =====================================================

      if (!cleanEmail) {

        setError(
          "Please enter your email address."
        );

        return;
      }


      if (!password) {

        setError(
          "Please enter your password."
        );

        return;
      }


      try {

        setLoading(true);


        // ===================================================
        // LOGIN REQUEST
        // ===================================================

        const response =
          await fetch(
            `${API_URL}/auth/login`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",

                Accept:
                  "application/json",
              },

              body: JSON.stringify(
                {
                  email:
                    cleanEmail,

                  password:
                    password,
                }
              ),
            }
          );


        let data = {};


        try {

          data =
            await response.json();

        } catch {

          data = {};

        }


        // ===================================================
        // LOGIN FAILED
        // ===================================================

        if (!response.ok) {

          throw createApiError(
            data,
            "Login failed."
          );

        }


        // ===================================================
        // TOKEN REQUIRED
        // ===================================================

        if (
          !data.access_token
        ) {

          throw new Error(
            "Authentication token was not returned by the server."
          );

        }


        // ===================================================
        // SAVE JWT
        // ===================================================

        localStorage.setItem(
          "access_token",
          data.access_token
        );


        // Remove old compatibility token

        localStorage.removeItem(
          "token"
        );


        // ===================================================
        // SAVE USER
        // ===================================================

        if (data.user) {

          localStorage.setItem(
            "user",
            JSON.stringify(
              data.user
            )
          );

        } else {

          localStorage.removeItem(
            "user"
          );

        }


        // ===================================================
        // SUCCESS
        // ===================================================

        setSuccess(
          "Login successful."
        );


        const destination =
          data?.user?.role === "admin"
            ? "/admin"
            : "/";

        navigate(destination, {
          replace: true,
        });

      } catch (err) {

        console.error(
          "Login error:",
          err
        );


        // ===================================================
        // EMAIL NOT VERIFIED
        // ===================================================

        if (
          err.code ===
          "email_not_verified"
        ) {

          setUnverifiedEmail(
            err.email ||
              cleanEmail
          );

        }


        setError(
          err.message ||
            "Unable to connect to the server."
        );

      } finally {

        setLoading(false);

      }

    };


  // =========================================================
  // RESEND VERIFICATION EMAIL
  // =========================================================

  const handleResendVerification =
    async () => {

      if (!unverifiedEmail) {
        return;
      }


      setError("");
      setSuccess("");


      try {

        setResendLoading(
          true
        );


        const response =
          await fetch(
            `${API_URL}/auth/resend-verification`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",

                Accept:
                  "application/json",
              },

              body: JSON.stringify(
                {
                  email:
                    unverifiedEmail,
                }
              ),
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

          throw createApiError(
            data,
            "Unable to resend verification email."
          );

        }


        setSuccess(
          data.message ||
            "A new verification email has been sent. Please check your inbox."
        );


        // Keep email so user can resend later
        // if necessary.

      } catch (err) {

        console.error(
          "Resend verification error:",
          err
        );


        setError(
          err.message ||
            "Unable to resend verification email."
        );

      } finally {

        setResendLoading(
          false
        );

      }

    };


  // =========================================================
  // GOOGLE
  // =========================================================

  const handleGoogleLogin =
    () => {

      setError("");
      setSuccess("");


      window.location.href =
        `${API_URL}/auth/google`;

    };


  // =========================================================
  // GITHUB
  // =========================================================

  const handleGitHubLogin =
    () => {

      setError("");
      setSuccess("");


      window.location.href =
        `${API_URL}/auth/github`;

    };


  // =========================================================
  // UI
  // =========================================================

  return (

    <div style={styles.page}>

      <div style={styles.card}>

        {/* ===================================================
            LOGO
        ==================================================== */}

        <div style={styles.logo}>
          AI
        </div>


        {/* ===================================================
            HEADER
        ==================================================== */}

        <h1 style={styles.heading}>
          Welcome back
        </h1>


        <p style={styles.subtitle}>
          Sign in to continue to your
          AI workspace.
        </p>


        {/* ===================================================
            LOGIN FORM
        ==================================================== */}

        <form
          onSubmit={
            handleSubmit
          }
          style={
            styles.form
          }
        >

          {/* EMAIL */}

          <div
            style={
              styles.formGroup
            }
          >

            <label
              htmlFor="login-email"
              style={styles.label}
            >
              Email Address
            </label>


            <input
              id="login-email"

              type="email"

              value={email}

              onChange={(event) => {

                setEmail(
                  event.target.value
                );


                // If the user changes email,
                // hide the old resend button.

                if (
                  unverifiedEmail
                ) {

                  setUnverifiedEmail(
                    ""
                  );

                }

              }}

              placeholder="you@example.com"

              autoComplete="email"

              disabled={
                loading ||
                resendLoading
              }

              style={styles.input}

              required
            />

          </div>


          {/* PASSWORD */}

          <div
            style={
              styles.formGroup
            }
          >

            <div
              style={
                styles.passwordHeader
              }
            >

              <label
                htmlFor="login-password"
                style={styles.label}
              >
                Password
              </label>


              <Link
                to="/forgot-password"
                style={styles.smallLink}
              >
                Forgot password?
              </Link>

            </div>


            <div
              style={
                styles.passwordWrapper
              }
            >

              <input
                id="login-password"

                type={
                  showPassword
                    ? "text"
                    : "password"
                }

                value={
                  password
                }

                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }

                placeholder="Enter your password"

                autoComplete="current-password"

                disabled={
                  loading ||
                  resendLoading
                }

                style={
                  styles.passwordInput
                }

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

                disabled={
                  loading ||
                  resendLoading
                }

                style={
                  styles.showButton
                }
              >

                {showPassword
                  ? "Hide"
                  : "Show"}

              </button>

            </div>

          </div>


          {/* =================================================
              ERROR
          ================================================== */}

          {error && (

            <div
              style={
                styles.errorBox
              }

              role="alert"
            >

              <div
                style={
                  styles.messageIcon
                }
              >
                !
              </div>


              <div>
                {error}
              </div>

            </div>

          )}


          {/* =================================================
              SUCCESS
          ================================================== */}

          {success && (

            <div
              style={
                styles.successBox
              }

              role="status"
            >

              <div
                style={
                  styles.successMessageIcon
                }
              >
                ✓
              </div>


              <div>
                {success}
              </div>

            </div>

          )}


          {/* =================================================
              UNVERIFIED EMAIL
          ================================================== */}

          {unverifiedEmail && (

            <div
              style={
                styles.verificationBox
              }
            >

              <div
                style={
                  styles.verificationTitle
                }
              >
                Email verification required
              </div>


              <div
                style={
                  styles.verificationText
                }
              >

                Your account uses:

                <strong>
                  {" "}
                  {unverifiedEmail}
                </strong>

              </div>


              <div
                style={
                  styles.verificationText
                }
              >
                Check your inbox and spam
                folder for the verification
                email.
              </div>


              <button
                type="button"

                onClick={
                  handleResendVerification
                }

                disabled={
                  resendLoading
                }

                style={{
                  ...styles.resendButton,

                  opacity:
                    resendLoading
                      ? 0.65
                      : 1,

                  cursor:
                    resendLoading
                      ? "not-allowed"
                      : "pointer",
                }}
              >

                {resendLoading
                  ? "Sending..."
                  : "Resend Verification Email"}

              </button>

            </div>

          )}


          {/* =================================================
              LOGIN BUTTON
          ================================================== */}

          <button
            type="submit"

            disabled={
              loading ||
              resendLoading
            }

            style={{
              ...styles.primaryButton,

              opacity:
                loading ||
                resendLoading
                  ? 0.65
                  : 1,

              cursor:
                loading ||
                resendLoading
                  ? "not-allowed"
                  : "pointer",
            }}
          >

            {loading
              ? "Signing in..."
              : "Sign in"}

          </button>

        </form>


        {/* ===================================================
            DIVIDER
        ==================================================== */}

        <div style={styles.divider}>

          <div
            style={
              styles.dividerLine
            }
          />


          <span
            style={
              styles.dividerText
            }
          >
            or continue with
          </span>


          <div
            style={
              styles.dividerLine
            }
          />

        </div>


        {/* ===================================================
            GOOGLE
        ==================================================== */}

        <button
          type="button"

          onClick={
            handleGoogleLogin
          }

          disabled={
            loading ||
            resendLoading
          }

          style={
            styles.oauthButton
          }
        >

          <span
            style={
              styles.googleIcon
            }
          >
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

          onClick={
            handleGitHubLogin
          }

          disabled={
            loading ||
            resendLoading
          }

          style={
            styles.oauthButton
          }
        >

          <span
            style={
              styles.githubIcon
            }
          >
            GH
          </span>


          <span>
            Continue with GitHub
          </span>

        </button>


        {/* ===================================================
            REGISTER
        ==================================================== */}

        <div
          style={
            styles.footer
          }
        >

          Don't have an account?{" "}


          <Link
            to="/register"
            style={
              styles.link
            }
          >
            Create account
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

    background:
      "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },


  card: {
    width: "100%",
    maxWidth: "400px",
  },


  // =========================================================
  // LOGO
  // =========================================================

  logo: {
    width: "46px",
    height: "46px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin:
      "0 auto 22px",

    borderRadius:
      "13px",

    background:
      "#111111",

    color:
      "#ffffff",

    fontSize:
      "14px",

    fontWeight:
      "700",
  },


  // =========================================================
  // HEADER
  // =========================================================

  heading: {
    margin: "0",

    textAlign:
      "center",

    color:
      "#202123",

    fontSize:
      "27px",

    fontWeight:
      "650",
  },


  subtitle: {
    margin:
      "8px 0 28px",

    textAlign:
      "center",

    color:
      "#777777",

    fontSize:
      "13px",

    lineHeight:
      "1.5",
  },


  // =========================================================
  // FORM
  // =========================================================

  form: {
    display:
      "flex",

    flexDirection:
      "column",

    gap:
      "17px",
  },


  formGroup: {
    display:
      "flex",

    flexDirection:
      "column",

    gap:
      "7px",
  },


  label: {
    color:
      "#333333",

    fontSize:
      "12px",

    fontWeight:
      "600",
  },


  input: {
    width:
      "100%",

    padding:
      "12px 13px",

    boxSizing:
      "border-box",

    border:
      "1px solid #dddddd",

    borderRadius:
      "9px",

    outline:
      "none",

    background:
      "#ffffff",

    color:
      "#222222",

    fontSize:
      "13px",
  },


  // =========================================================
  // PASSWORD
  // =========================================================

  passwordHeader: {
    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "space-between",
  },


  passwordWrapper: {
    display:
      "flex",

    alignItems:
      "center",

    border:
      "1px solid #dddddd",

    borderRadius:
      "9px",

    overflow:
      "hidden",

    background:
      "#ffffff",
  },


  passwordInput: {
    width:
      "100%",

    padding:
      "12px 13px",

    border:
      "none",

    outline:
      "none",

    background:
      "transparent",

    color:
      "#222222",

    fontSize:
      "13px",
  },


  showButton: {
    padding:
      "0 13px",

    border:
      "none",

    background:
      "transparent",

    color:
      "#555555",

    cursor:
      "pointer",

    fontSize:
      "11px",

    fontWeight:
      "600",
  },


  smallLink: {
    color:
      "#555555",

    textDecoration:
      "none",

    fontSize:
      "11px",
  },


  // =========================================================
  // MESSAGES
  // =========================================================

  errorBox: {
    display:
      "flex",

    alignItems:
      "flex-start",

    gap:
      "9px",

    padding:
      "11px 12px",

    border:
      "1px solid #ffd8d8",

    borderRadius:
      "8px",

    background:
      "#fff4f4",

    color:
      "#b42318",

    fontSize:
      "12px",

    lineHeight:
      "1.5",
  },


  successBox: {
    display:
      "flex",

    alignItems:
      "flex-start",

    gap:
      "9px",

    padding:
      "11px 12px",

    border:
      "1px solid #ccebd9",

    borderRadius:
      "8px",

    background:
      "#edf9f2",

    color:
      "#16794a",

    fontSize:
      "12px",

    lineHeight:
      "1.5",
  },


  messageIcon: {
    minWidth:
      "19px",

    height:
      "19px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    borderRadius:
      "50%",

    background:
      "#ffe2e2",

    fontWeight:
      "700",

    fontSize:
      "11px",
  },


  successMessageIcon: {
    minWidth:
      "19px",

    height:
      "19px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    borderRadius:
      "50%",

    background:
      "#d7f2e2",

    fontWeight:
      "700",

    fontSize:
      "11px",
  },


  // =========================================================
  // EMAIL VERIFICATION
  // =========================================================

  verificationBox: {
    padding:
      "13px",

    border:
      "1px solid #e1e1e1",

    borderRadius:
      "9px",

    background:
      "#fafafa",
  },


  verificationTitle: {
    marginBottom:
      "6px",

    color:
      "#222222",

    fontSize:
      "12px",

    fontWeight:
      "700",
  },


  verificationText: {
    marginBottom:
      "6px",

    color:
      "#666666",

    fontSize:
      "11px",

    lineHeight:
      "1.5",

    overflowWrap:
      "anywhere",
  },


  resendButton: {
    width:
      "100%",

    marginTop:
      "7px",

    padding:
      "10px 12px",

    border:
      "1px solid #d5d5d5",

    borderRadius:
      "7px",

    background:
      "#ffffff",

    color:
      "#222222",

    fontSize:
      "11px",

    fontWeight:
      "600",
  },


  // =========================================================
  // PRIMARY BUTTON
  // =========================================================

  primaryButton: {
    width:
      "100%",

    padding:
      "12px 16px",

    border:
      "none",

    borderRadius:
      "9px",

    background:
      "#111111",

    color:
      "#ffffff",

    fontSize:
      "13px",

    fontWeight:
      "600",
  },


  // =========================================================
  // DIVIDER
  // =========================================================

  divider: {
    display:
      "flex",

    alignItems:
      "center",

    gap:
      "12px",

    margin:
      "24px 0 16px",
  },


  dividerLine: {
    flex:
      "1",

    height:
      "1px",

    background:
      "#e7e7e7",
  },


  dividerText: {
    color:
      "#999999",

    fontSize:
      "11px",

    whiteSpace:
      "nowrap",
  },


  // =========================================================
  // OAUTH
  // =========================================================

  oauthButton: {
    width:
      "100%",

    minHeight:
      "44px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    gap:
      "10px",

    marginBottom:
      "10px",

    border:
      "1px solid #dddddd",

    borderRadius:
      "9px",

    background:
      "#ffffff",

    color:
      "#222222",

    cursor:
      "pointer",

    fontSize:
      "13px",

    fontWeight:
      "600",
  },


  googleIcon: {
    width:
      "21px",

    height:
      "21px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    border:
      "1px solid #dddddd",

    borderRadius:
      "50%",

    fontSize:
      "11px",

    fontWeight:
      "700",
  },


  githubIcon: {
    minWidth:
      "23px",

    height:
      "21px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    borderRadius:
      "5px",

    background:
      "#111111",

    color:
      "#ffffff",

    fontSize:
      "8px",

    fontWeight:
      "700",
  },


  // =========================================================
  // FOOTER
  // =========================================================

  footer: {
    marginTop:
      "22px",

    textAlign:
      "center",

    color:
      "#777777",

    fontSize:
      "12px",
  },


  link: {
    color:
      "#111111",

    textDecoration:
      "none",

    fontWeight:
      "600",
  },

};


export default Login;