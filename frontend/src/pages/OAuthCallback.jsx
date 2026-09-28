import { useEffect, useState } from "react";
import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";


function OAuthCallback() {
  const navigate = useNavigate();

  const [searchParams] =
    useSearchParams();

  const [error, setError] =
    useState("");


  useEffect(() => {
    // =======================================================
    // GET JWT FROM URL
    // =======================================================

    const token =
      searchParams.get("token");


    const oauthError =
      searchParams.get("oauth_error");


    // =======================================================
    // OAUTH ERROR
    // =======================================================

    if (oauthError) {
      console.error(
        "OAuth error:",
        oauthError
      );

      setError(
        "Google or GitHub sign-in failed."
      );


      const timer = setTimeout(() => {
        navigate(
          `/login?oauth_error=${encodeURIComponent(
            oauthError
          )}`,
          {
            replace: true,
          }
        );
      }, 2000);


      return () =>
        clearTimeout(timer);
    }


    // =======================================================
    // TOKEN NOT FOUND
    // =======================================================

    if (!token) {
      setError(
        "Authentication token was not received."
      );


      const timer = setTimeout(() => {
        navigate(
          "/login",
          {
            replace: true,
          }
        );
      }, 2000);


      return () =>
        clearTimeout(timer);
    }


    // =======================================================
    // SAVE JWT
    // =======================================================

    localStorage.setItem(
      "access_token",
      token
    );


    // Compatibility with older code if your
    // ProtectedRoute uses "token".
    localStorage.setItem(
      "token",
      token
    );


    // =======================================================
    // REMOVE OLD USER CACHE
    // =======================================================

    localStorage.removeItem(
      "user"
    );


    // =======================================================
    // REDIRECT TO WORKSPACE
    // =======================================================

    navigate(
      "/",
      {
        replace: true,
      }
    );

  }, [
    navigate,
    searchParams,
  ]);


  // =========================================================
  // UI
  // =========================================================

  return (
    <div style={styles.page}>

      <div style={styles.card}>

        <div style={styles.logo}>
          AI
        </div>


        {!error ? (
          <>

            <div style={styles.spinner} />

            <h2 style={styles.title}>
              Signing you in
            </h2>

            <p style={styles.text}>
              Please wait while we complete
              your authentication.
            </p>

          </>
        ) : (
          <>

            <div style={styles.errorIcon}>
              !
            </div>

            <h2 style={styles.title}>
              Sign-in failed
            </h2>

            <p style={styles.errorText}>
              {error}
            </p>

            <p style={styles.text}>
              Returning to the login page...
            </p>

          </>
        )}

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

    padding: "20px",

    boxSizing: "border-box",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },


  card: {
    width: "100%",
    maxWidth: "380px",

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

    fontSize: "15px",
    fontWeight: "700",
  },


  spinner: {
    width: "34px",
    height: "34px",

    margin: "0 auto 22px",

    border: "3px solid #eeeeee",
    borderTop: "3px solid #111111",

    borderRadius: "50%",

    animation:
      "oauth-spin 0.8s linear infinite",
  },


  errorIcon: {
    width: "42px",
    height: "42px",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    margin: "0 auto 20px",

    borderRadius: "50%",

    background: "#fff0f0",
    color: "#c62828",

    fontSize: "20px",
    fontWeight: "700",
  },


  title: {
    margin: "0 0 8px",

    color: "#202123",

    fontSize: "22px",
    fontWeight: "650",
  },


  text: {
    margin: "0",

    color: "#777777",

    fontSize: "13px",
    lineHeight: "1.6",
  },


  errorText: {
    margin: "0 0 8px",

    color: "#c62828",

    fontSize: "13px",
    lineHeight: "1.6",
  },
};


export default OAuthCallback;