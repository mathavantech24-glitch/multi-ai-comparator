import {
  useEffect,
  useState,
} from "react";

import {
  Navigate,
} from "react-router-dom";


const API_URL =
  "https://multi-ai-comparator-api.onrender.com";


function ProtectedRoute({
  children,
}) {

  const [
    status,
    setStatus,
  ] = useState("checking");


  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");


  // =========================================================
  // VERIFY AUTHENTICATION
  // =========================================================

  useEffect(() => {

    let isMounted = true;


    const verifyAuthentication =
      async () => {

        // =====================================================
        // GET JWT
        //
        // access_token:
        //   Normal login
        //   Google OAuth
        //   GitHub OAuth
        //
        // token:
        //   Backward compatibility
        // =====================================================

        const token =
          localStorage.getItem(
            "access_token"
          ) ||
          localStorage.getItem(
            "token"
          );


        // =====================================================
        // NO TOKEN
        // =====================================================

        if (!token) {

          if (isMounted) {
            setStatus(
              "unauthenticated"
            );
          }

          return;
        }


        // =====================================================
        // VERIFY TOKEN WITH FASTAPI
        // =====================================================

        try {

          const response =
            await fetch(
              `${API_URL}/auth/me`,
              {
                method: "GET",

                headers: {
                  Authorization:
                    `Bearer ${token}`,

                  Accept:
                    "application/json",
                },
              }
            );


          // ===================================================
          // TOKEN EXPIRED / INVALID
          // ===================================================

          if (
            response.status === 401 ||
            response.status === 403
          ) {

            localStorage.removeItem(
              "access_token"
            );

            localStorage.removeItem(
              "token"
            );

            localStorage.removeItem(
              "user"
            );


            if (isMounted) {
              setStatus(
                "unauthenticated"
              );
            }

            return;
          }


          // ===================================================
          // OTHER BACKEND ERROR
          // ===================================================

          if (!response.ok) {

            let message =
              "Unable to verify your session.";


            try {

              const data =
                await response.json();


              if (
                typeof data?.detail ===
                "string"
              ) {

                message =
                  data.detail;

              }

            } catch {
              // Keep default message.
            }


            throw new Error(
              message
            );
          }


          // ===================================================
          // GET CURRENT USER
          // ===================================================

          const user =
            await response.json();


          // ===================================================
          // VALIDATE USER RESPONSE
          // ===================================================

          if (
            !user ||
            !user.id ||
            !user.email
          ) {

            throw new Error(
              "Invalid user information returned by the server."
            );
          }


          // ===================================================
          // NORMALIZE TOKEN STORAGE
          // ===================================================

          localStorage.setItem(
            "access_token",
            token
          );


          // Remove old compatibility token.
          // OAuthCallback may temporarily create both.
          localStorage.removeItem(
            "token"
          );


          // ===================================================
          // SAVE LATEST USER PROFILE
          // ===================================================

          localStorage.setItem(
            "user",
            JSON.stringify(
              user
            )
          );


          // ===================================================
          // AUTHENTICATED
          // ===================================================

          if (isMounted) {

            setErrorMessage("");

            setStatus(
              "authenticated"
            );

          }

        } catch (error) {

          console.error(
            "Authentication verification error:",
            error
          );


          // ===================================================
          // IMPORTANT
          //
          // Network/server errors should NOT delete JWT.
          // User may still have a valid login session.
          // ===================================================

          if (isMounted) {

            setErrorMessage(
              error?.message ||
              "Unable to connect to the FastAPI server."
            );

            setStatus(
              "server_error"
            );

          }

        }

      };


    verifyAuthentication();


    // =========================================================
    // CLEANUP
    // =========================================================

    return () => {

      isMounted = false;

    };

  }, []);


  // =========================================================
  // CHECKING SESSION
  // =========================================================

  if (
    status === "checking"
  ) {

    return (

      <div style={styles.page}>

        <div
          style={styles.loader}
        />


        <h3 style={styles.title}>
          Checking your session...
        </h3>


        <p style={styles.subText}>
          Please wait a moment.
        </p>

      </div>

    );

  }


  // =========================================================
  // NOT AUTHENTICATED
  // =========================================================

  if (
    status ===
    "unauthenticated"
  ) {

    return (

      <Navigate
        to="/login"
        replace
      />

    );

  }


  // =========================================================
  // BACKEND CONNECTION ERROR
  // =========================================================

  if (
    status === "server_error"
  ) {

    return (

      <div style={styles.page}>

        <div
          style={styles.errorIcon}
        >
          !
        </div>


        <h2
          style={styles.errorTitle}
        >
          Backend unavailable
        </h2>


        <p style={styles.message}>
          {errorMessage}
        </p>


        <p style={styles.helpText}>
          Make sure the FastAPI backend
          is running.
        </p>


        <div style={styles.command}>

          python -m uvicorn
          main:app --reload

        </div>


        <div
          style={styles.buttonGroup}
        >

          <button
            type="button"

            style={styles.button}

            onClick={() =>
              window.location.reload()
            }
          >
            Try again
          </button>


          <button
            type="button"

            style={
              styles.secondaryButton
            }

            onClick={() => {

              localStorage.removeItem(
                "access_token"
              );

              localStorage.removeItem(
                "token"
              );

              localStorage.removeItem(
                "user"
              );


              window.location.href =
                "/login";

            }}
          >
            Back to login
          </button>

        </div>

      </div>

    );

  }


  // =========================================================
  // AUTHENTICATED
  // =========================================================

  if (
    status ===
    "authenticated"
  ) {

    return children;

  }


  // =========================================================
  // FALLBACK
  // =========================================================

  return (

    <Navigate
      to="/login"
      replace
    />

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
    flexDirection: "column",

    alignItems: "center",
    justifyContent: "center",

    padding: "20px",

    boxSizing: "border-box",

    background: "#ffffff",

    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',

    textAlign: "center",
  },


  // =========================================================
  // LOADING
  // =========================================================

  loader: {
    width: "32px",
    height: "32px",

    marginBottom: "18px",

    border:
      "3px solid #e8e8e8",

    borderTopColor:
      "#111111",

    borderRadius:
      "50%",

    animation:
      "spin 0.8s linear infinite",
  },


  title: {
    margin: "0",

    color: "#333333",

    fontSize: "15px",
    fontWeight: "600",
  },


  subText: {
    margin:
      "7px 0 0",

    color:
      "#999999",

    fontSize:
      "12px",
  },


  // =========================================================
  // ERROR
  // =========================================================

  errorIcon: {
    width: "48px",
    height: "48px",

    display: "flex",

    alignItems: "center",
    justifyContent: "center",

    marginBottom: "16px",

    borderRadius: "50%",

    background:
      "#fff1f1",

    color:
      "#c62828",

    fontSize: "22px",
    fontWeight: "700",
  },


  errorTitle: {
    margin:
      "0 0 8px",

    color:
      "#222222",

    fontSize:
      "21px",

    fontWeight:
      "650",
  },


  message: {
    maxWidth:
      "400px",

    margin:
      "0 0 8px",

    color:
      "#666666",

    fontSize:
      "13px",

    lineHeight:
      "1.6",
  },


  helpText: {
    margin:
      "0 0 14px",

    color:
      "#999999",

    fontSize:
      "11px",
  },


  command: {
    maxWidth:
      "100%",

    marginBottom:
      "20px",

    padding:
      "10px 14px",

    border:
      "1px solid #e5e5e5",

    borderRadius:
      "8px",

    background:
      "#f7f7f7",

    color:
      "#444444",

    fontFamily:
      "Consolas, monospace",

    fontSize:
      "11px",

    overflowWrap:
      "anywhere",
  },


  // =========================================================
  // BUTTONS
  // =========================================================

  buttonGroup: {
    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    flexWrap:
      "wrap",

    gap:
      "9px",
  },


  button: {
    minWidth:
      "105px",

    padding:
      "10px 17px",

    border:
      "1px solid #111111",

    borderRadius:
      "8px",

    background:
      "#111111",

    color:
      "#ffffff",

    cursor:
      "pointer",

    fontSize:
      "12px",

    fontWeight:
      "600",
  },


  secondaryButton: {
    minWidth:
      "105px",

    padding:
      "10px 17px",

    border:
      "1px solid #dddddd",

    borderRadius:
      "8px",

    background:
      "#ffffff",

    color:
      "#333333",

    cursor:
      "pointer",

    fontSize:
      "12px",

    fontWeight:
      "600",
  },

};


export default ProtectedRoute;