import {
  Navigate,
  Route,
  Routes,
} from "react-router-dom";


import Login
  from "./pages/Login";

import Register
  from "./pages/Register";

import ForgotPassword
  from "./pages/ForgotPassword";

import ResetPassword
  from "./pages/ResetPassword";

import VerifyEmail
  from "./pages/VerifyEmail";

import OAuthCallback
  from "./pages/OAuthCallback";

import Workspace
  from "./pages/Workspace";

import AIReport
  from "./pages/AIReport";


// ============================================================
// ADMIN
// ============================================================

import AdminDashboard
  from "./pages/AdminDashboard";


// ============================================================
// PROTECTED ROUTES
// ============================================================

import ProtectedRoute
  from "./components/ProtectedRoute";

import ProtectedAdminRoute
  from "./components/ProtectedAdminRoute";


function App() {

  return (

    <Routes>

      {/* =====================================================
          PUBLIC ROUTES
      ===================================================== */}


      {/* LOGIN */}

      <Route
        path="/login"
        element={
          <Login />
        }
      />


      {/* REGISTER */}

      <Route
        path="/register"
        element={
          <Register />
        }
      />


      {/* VERIFY EMAIL */}

      <Route
        path="/verify-email"
        element={
          <VerifyEmail />
        }
      />


      {/* FORGOT PASSWORD */}

      <Route
        path="/forgot-password"
        element={
          <ForgotPassword />
        }
      />


      {/* RESET PASSWORD */}

      <Route
        path="/reset-password"
        element={
          <ResetPassword />
        }
      />


      {/* OAUTH CALLBACK */}

      <Route
        path="/oauth/callback"
        element={
          <OAuthCallback />
        }
      />


      {/* =====================================================
          USER PROTECTED ROUTES
      ===================================================== */}


      {/* WORKSPACE */}

      <Route
        path="/"
        element={

          <ProtectedRoute>

            <Workspace />

          </ProtectedRoute>

        }
      />


      {/* AI VISUAL REPORT */}

      <Route
        path="/ai-report"
        element={

          <ProtectedRoute>

            <AIReport />

          </ProtectedRoute>

        }
      />


      {/* =====================================================
          ADMIN PROTECTED ROUTES
      ===================================================== */}


      {/* ADMIN DASHBOARD */}

      <Route
        path="/admin"
        element={

          <ProtectedAdminRoute>

            <AdminDashboard />

          </ProtectedAdminRoute>

        }
      />


      {/* =====================================================
          INVALID URL
      ===================================================== */}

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

  );

}


export default App;