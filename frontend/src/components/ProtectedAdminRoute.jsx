import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://multi-ai-comparator-api.onrender.com";

/*
============================================================
PROTECTED ADMIN ROUTE

Purpose:
- Prevent unauthenticated users from opening /admin
- Prevent normal users from opening /admin
- Verify the user with the backend
- Allow only role === "admin"

Expected backend endpoint:

GET /auth/me

Response example:

{
  "id": "...",
  "name": "Admin",
  "email": "admin@example.com",
  "role": "admin"
}
============================================================
*/

function getStoredToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("authToken") ||
    ""
  );
}

function ProtectedAdminRoute({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let cancelled = false;

    const verifyAdmin = async () => {
      const token = getStoredToken();

      // No login token.
      if (!token) {
        if (!cancelled) {
          setStatus("unauthenticated");
        }

        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/auth/me`,
          {
            method: "GET",

            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401) {
          if (!cancelled) {
            setStatus("unauthenticated");
          }

          return;
        }

        if (response.status === 403) {
          if (!cancelled) {
            setStatus("forbidden");
          }

          return;
        }

        if (!response.ok) {
          throw new Error(
            `Authentication check failed: ${response.status}`
          );
        }

        const user = await response.json();

        const role = String(
          user?.role || ""
        )
          .trim()
          .toLowerCase();

        if (!cancelled) {
          if (role === "admin") {
            setStatus("authorized");
          } else {
            setStatus("forbidden");
          }
        }
      } catch (error) {
        console.error(
          "Admin verification failed:",
          error
        );

        if (!cancelled) {
          setStatus("error");
        }
      }
    };

    verifyAdmin();

    return () => {
      cancelled = true;
    };
  }, []);

  // =========================================================
  // CHECKING
  // =========================================================

  if (status === "checking") {
    return (
      <div className="admin-route-loading">
        <div className="admin-route-spinner" />

        <strong>
          Checking administrator access...
        </strong>

        <style>{`
          .admin-route-loading {
            min-height: 100vh;

            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;

            gap: 14px;

            background: #f7f8fa;
            color: #374151;

            font-family:
              Inter,
              system-ui,
              sans-serif;
          }

          .admin-route-loading strong {
            font-size: 13px;
            font-weight: 600;
          }

          .admin-route-spinner {
            width: 32px;
            height: 32px;

            border: 3px solid #dbeafe;
            border-top-color: #2563eb;

            border-radius: 50%;

            animation:
              adminRouteSpin
              700ms
              linear
              infinite;
          }

          @keyframes adminRouteSpin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </div>
    );
  }

  // =========================================================
  // NOT LOGGED IN
  // =========================================================

  if (status === "unauthenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          message:
            "Please sign in to access the admin panel.",
        }}
      />
    );
  }

  // =========================================================
  // NORMAL USER
  // =========================================================

  if (status === "forbidden") {
    return (
      <Navigate
        to="/"
        replace
        state={{
          message:
            "Administrator access is required.",
        }}
      />
    );
  }

  // =========================================================
  // BACKEND ERROR
  // =========================================================

  if (status === "error") {
    return (
      <div className="admin-route-error">
        <div>
          <h2>
            Unable to verify administrator access
          </h2>

          <p>
            The authentication server could not be
            reached. Make sure the FastAPI backend is
            running and try again.
          </p>

          <button
            type="button"
            onClick={() =>
              window.location.reload()
            }
          >
            Try again
          </button>
        </div>

        <style>{`
          .admin-route-error {
            min-height: 100vh;

            display: grid;
            place-items: center;

            padding: 24px;

            background: #f7f8fa;

            font-family:
              Inter,
              system-ui,
              sans-serif;
          }

          .admin-route-error > div {
            width: min(440px, 100%);

            padding: 28px;

            border: 1px solid #e5e7eb;
            border-radius: 16px;

            background: white;

            text-align: center;
          }

          .admin-route-error h2 {
            margin: 0 0 10px;

            color: #111827;

            font-size: 19px;
          }

          .admin-route-error p {
            margin: 0;

            color: #6b7280;

            font-size: 13px;
            line-height: 1.6;
          }

          .admin-route-error button {
            margin-top: 18px;

            padding: 9px 15px;

            border: 0;
            border-radius: 8px;

            background: #2563eb;
            color: white;

            cursor: pointer;
          }
        `}</style>
      </div>
    );
  }

  // =========================================================
  // ADMIN
  // =========================================================

  return children;
}

export default ProtectedAdminRoute;