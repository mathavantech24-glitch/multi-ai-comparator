import {
  lazy,
  Suspense,
} from "react";

import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// ============================================================
// LAZY-LOADED PAGES
// ============================================================

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const OAuthCallback = lazy(() => import("./pages/OAuthCallback"));

const Workspace = lazy(() => import("./pages/Workspace"));
const AIReport = lazy(() => import("./pages/AIReport"));

// ============================================================
// ADMIN
// ============================================================

const AdminDashboard = lazy(
  () => import("./pages/AdminDashboard")
);

// ============================================================
// PROTECTED ROUTES
// Keep these eager because they are small route guards.
// ============================================================

import ProtectedRoute from "./components/ProtectedRoute";
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";

// ============================================================
// PAGE LOADING FALLBACK
// ============================================================

function PageLoader() {
  return (
    <div className="app-loading">
      <div className="app-loading-spinner" />
      <p>Loading workspace...</p>
    </div>
  );
}

// ============================================================
// APP
// ============================================================

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/verify-email"
          element={<VerifyEmail />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/oauth/callback"
          element={<OAuthCallback />}
        />

        {/* USER PROTECTED ROUTES */}

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Workspace />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ai-report"
          element={
            <ProtectedRoute>
              <AIReport />
            </ProtectedRoute>
          }
        />

        {/* ADMIN PROTECTED ROUTE */}

        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminDashboard />
            </ProtectedAdminRoute>
          }
        />

        {/* INVALID URL */}

        <Route
          path="*"
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </Suspense>
  );
}

export default App;