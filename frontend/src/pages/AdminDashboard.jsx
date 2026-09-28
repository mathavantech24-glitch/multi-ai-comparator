import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Activity,
  BarChart3,
  Bot,
  CirclePower,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  Gauge,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserCog,
  UserMinus,
  Users,
  X,
} from "lucide-react";


// ============================================================
// API CONFIGURATION
// ============================================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://multi-ai-comparator-api.onrender.com"
).replace(/\/+$/, "");


// ============================================================
// MENU
// ============================================================

const menuItems = [
  {
    id: "overview",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "users",
    label: "Users",
    icon: Users,
  },
  {
    id: "models",
    label: "AI Models",
    icon: Bot,
  },
  {
    id: "conversations",
    label: "Conversations",
    icon: MessageSquare,
  },
  {
    id: "images",
    label: "Images",
    icon: Image,
  },
  {
    id: "search",
    label: "Web Search",
    icon: Search,
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    id: "health",
    label: "System Health",
    icon: Activity,
  },
  {
    id: "reports",
    label: "Reports",
    icon: FileText,
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
  },
];


// ============================================================
// DEFAULT DATA
// ============================================================

const defaultStats = {
  users: 0,
  admins: 0,
  history: 0,
  comparisons: 0,
  chats: 0,
  uploads: 0,
  images: 0,
  web_searches: 0,
};


const defaultServices = {
  backend: {
    status: "checking",
    available: false,
  },

  database: {
    status: "checking",
    available: false,
  },

  gemini: {
    status: "checking",
    available: false,
  },

  openrouter: {
    status: "checking",
    available: false,
  },

  deepseek: {
    status: "checking",
    available: false,
  },

  qwen: {
    status: "checking",
    available: false,
  },

  vision: {
    status: "checking",
    available: false,
  },

  image_generation: {
    status: "checking",
    available: false,
  },

  web_search: {
    status: "checking",
    available: false,
  },

  document_analysis: {
    status: "checking",
    available: false,
  },
};


// ============================================================
// TOKEN HELPERS
// ============================================================

function getAuthToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("authToken") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("access_token") ||
    sessionStorage.getItem("authToken") ||
    ""
  );
}


function clearAuthStorage() {
  [
    "token",
    "access_token",
    "authToken",
    "user",
    "currentUser",
  ].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}


// ============================================================
// FORMATTERS
// ============================================================

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return new Intl.NumberFormat().format(number);
}


function normalizeStatus(status, available) {
  const value = String(status || "")
    .trim()
    .toLowerCase();

  if (
    value === "online" ||
    value === "available" ||
    value === "success" ||
    value === "healthy" ||
    value === "ok"
  ) {
    return "online";
  }

  if (
    value === "offline" ||
    value === "unavailable" ||
    value === "error" ||
    value === "failed"
  ) {
    return "offline";
  }

  if (available === true) {
    return "online";
  }

  if (available === false && value !== "checking") {
    return "offline";
  }

  return "checking";
}


function getStatusLabel(status) {
  switch (status) {
    case "online":
      return "Online";

    case "offline":
      return "Offline";

    default:
      return "Checking";
  }
}


// ============================================================
// ADMIN DASHBOARD
// ============================================================

function AdminDashboard() {

  // ==========================================================
  // UI STATE
  // ==========================================================

  const [
    activeSection,
    setActiveSection,
  ] = useState("overview");

  const [
    sidebarCollapsed,
    setSidebarCollapsed,
  ] = useState(false);

  const [
    mobileSidebar,
    setMobileSidebar,
  ] = useState(false);


  // ==========================================================
  // DATA STATE
  // ==========================================================

  const [
    stats,
    setStats,
  ] = useState(defaultStats);

  const [
    services,
    setServices,
  ] = useState(defaultServices);

  const [
    adminProfile,
    setAdminProfile,
  ] = useState(null);

  const [
    generatedAt,
    setGeneratedAt,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    lastUpdated,
    setLastUpdated,
  ] = useState(null);



  // ==========================================================
  // USER MANAGEMENT STATE
  // ==========================================================
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [userActionId, setUserActionId] = useState(null);
  const [userPagination, setUserPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0,
    has_previous: false,
    has_next: false,
  });

  // ==========================================================
  // AI MODELS STATE
  // ==========================================================
  const [aiModels, setAiModels] = useState([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");
  const [modelActionId, setModelActionId] = useState(null);
  const [modelTestResults, setModelTestResults] = useState({});

  // ==========================================================
  // CURRENT MENU
  // ==========================================================

  const currentMenu = useMemo(() => {
    return (
      menuItems.find(
        (item) =>
          item.id === activeSection
      ) ||
      menuItems[0]
    );
  }, [activeSection]);



  // ==========================================================
  // AUTHENTICATED ADMIN REQUEST
  // ==========================================================
  const adminRequest = useCallback(async (path, options = {}) => {
    const token = getAuthToken();

    if (!token) {
      clearAuthStorage();
      window.location.replace("/login");
      throw new Error("Authentication required.");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
      cache: "no-store",
    });

    if (response.status === 401) {
      clearAuthStorage();
      window.location.replace("/login");
      throw new Error("Your session has expired.");
    }

    if (response.status === 403) {
      throw new Error("Administrator access is required.");
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(
        data?.detail ||
        data?.message ||
        `Request failed (${response.status}).`
      );
    }

    return data;
  }, []);

  // ==========================================================
  // LOAD ADMIN OVERVIEW
  // ==========================================================

  const loadAdminOverview = useCallback(
    async ({
      manualRefresh = false,
    } = {}) => {

      const token = getAuthToken();

      if (!token) {
        clearAuthStorage();

        window.location.replace(
          "/login"
        );

        return;
      }


      if (manualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");


      try {

        const response = await fetch(
          `${API_BASE_URL}/admin/overview`,
          {
            method: "GET",

            headers: {
              Accept: "application/json",
              Authorization:
                `Bearer ${token}`,
            },

            cache: "no-store",
          }
        );


        // ====================================================
        // SESSION EXPIRED
        // ====================================================

        if (response.status === 401) {

          clearAuthStorage();

          window.location.replace(
            "/login"
          );

          return;
        }


        // ====================================================
        // NOT ADMIN
        // ====================================================

        if (response.status === 403) {

          setError(
            "Administrator access is required."
          );

          return;
        }


        // ====================================================
        // OTHER HTTP ERROR
        // ====================================================

        if (!response.ok) {

          let detail = "";

          try {

            const errorData =
              await response.json();

            detail =
              errorData?.detail ||
              errorData?.message ||
              "";

          } catch {
            // Ignore JSON parsing error.
          }


          throw new Error(
            detail ||
            `Admin API returned ${response.status}.`
          );
        }


        // ====================================================
        // RESPONSE
        // ====================================================

        const data =
          await response.json();


        // ====================================================
        // STATS
        // ====================================================

        const incomingStats =
          data?.stats || {};


        setStats({
          users:
            incomingStats.users ?? 0,

          admins:
            incomingStats.admins ?? 0,

          history:
            incomingStats.history ?? 0,

          comparisons:
            incomingStats.comparisons ?? 0,

          chats:
            incomingStats.chats ?? 0,

          uploads:
            incomingStats.uploads ?? 0,

          images:
            incomingStats.images ?? 0,

          web_searches:
            incomingStats.web_searches ??
            incomingStats.searches ??
            0,
        });


        // ====================================================
        // SERVICES
        // ====================================================

        const incomingServices =
          data?.services ||
          data?.health ||
          {};


        setServices((previous) => ({
          ...previous,
          ...incomingServices,
        }));


        // ====================================================
        // ADMIN PROFILE
        // ====================================================

        if (data?.admin) {
          setAdminProfile(
            data.admin
          );
        }


        // ====================================================
        // GENERATED TIME
        // ====================================================

        setGeneratedAt(
          data?.generated_at ||
          null
        );

        setLastUpdated(
          new Date()
        );

      } catch (requestError) {

        console.error(
          "Unable to load admin overview:",
          requestError
        );

        setError(
          requestError?.message ||
          "Unable to connect to the admin API."
        );

      } finally {

        setLoading(false);
        setRefreshing(false);
      }

    },
    []
  );


  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {

    loadAdminOverview();

  }, [loadAdminOverview]);


  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = () => {

    clearAuthStorage();

    window.location.replace(
      "/login"
    );
  };


  // ==========================================================
  // MENU
  // ==========================================================

  const selectSection = (
    section
  ) => {

    setActiveSection(
      section
    );

    setMobileSidebar(
      false
    );
  };


  // ==========================================================
  // STAT CARD
  // ==========================================================

  const StatCard = ({
    title,
    value,
    icon: Icon,
    description,
  }) => {

    return (

      <article className="admin-stat-card">

        <div className="admin-stat-top">

          <div>

            <p className="admin-stat-label">
              {title}
            </p>

            <h3>
              {loading
                ? "—"
                : formatNumber(value)}
            </h3>

          </div>


          <div className="admin-stat-icon">

            <Icon size={21} />

          </div>

        </div>


        <p className="admin-stat-description">
          {description}
        </p>

      </article>
    );
  };


  // ==========================================================
  // HEALTH ROW
  // ==========================================================

  const HealthRow = ({
    label,
    service,
    icon: Icon = Server,
  }) => {

    const normalizedStatus =
      normalizeStatus(
        service?.status,
        service?.available
      );


    return (

      <div className="admin-health-row">

        <div className="admin-health-name">

          <div className="admin-health-icon">

            <Icon size={16} />

          </div>


          <div>

            <strong>
              {label}
            </strong>

            <span>
              Service availability
            </span>

          </div>

        </div>


        <div
          className={
            `admin-status admin-status-${normalizedStatus}`
          }
        >

          <span className="admin-status-dot" />

          {getStatusLabel(
            normalizedStatus
          )}

        </div>

      </div>
    );
  };


  // ==========================================================
  // OVERVIEW
  // ==========================================================

  const renderOverview = () => {

    return (

      <>

        {/* ===================================================
            WELCOME
        =================================================== */}

        <section className="admin-welcome">

          <div>

            <span className="admin-eyebrow">
              ADMINISTRATION
            </span>

            <h1>
              System Overview
            </h1>

            <p>
              Monitor users, AI activity,
              generated content and backend
              services.
            </p>

          </div>


          <button
            type="button"
            className="admin-refresh-button"
            disabled={
              loading ||
              refreshing
            }
            onClick={() =>
              loadAdminOverview({
                manualRefresh: true,
              })
            }
          >

            <RefreshCw
              size={17}
              className={
                refreshing
                  ? "admin-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh"}

          </button>

        </section>


        {/* ===================================================
            ERROR
        =================================================== */}

        {error && (

          <div className="admin-error">

            <ShieldCheck size={20} />

            <div>

              <strong>
                Admin API
              </strong>

              <span>
                {error}
              </span>

            </div>


            <button
              type="button"
              onClick={() =>
                loadAdminOverview({
                  manualRefresh: true,
                })
              }
            >
              Retry
            </button>

          </div>

        )}


        {/* ===================================================
            LAST UPDATE
        =================================================== */}

        {lastUpdated && !error && (

          <div className="admin-last-updated">

            <Activity size={13} />

            <span>
              Last updated{" "}
              {lastUpdated.toLocaleTimeString()}
            </span>

            {generatedAt && (
              <span className="admin-server-time">
                Server data generated{" "}
                {new Date(
                  generatedAt
                ).toLocaleString()}
              </span>
            )}

          </div>

        )}


        {/* ===================================================
            MAIN STATISTICS
        =================================================== */}

        <section className="admin-stats-grid">

          <StatCard
            title="Total Users"
            value={stats.users}
            icon={Users}
            description="Registered accounts"
          />


          <StatCard
            title="Administrators"
            value={stats.admins}
            icon={UserCog}
            description="Admin accounts"
          />


          <StatCard
            title="AI Comparisons"
            value={stats.comparisons}
            icon={Bot}
            description="Multi-model comparisons"
          />


          <StatCard
            title="Individual Chats"
            value={stats.chats}
            icon={MessageSquare}
            description="Single-model conversations"
          />


          <StatCard
            title="Generated Images"
            value={stats.images}
            icon={Image}
            description="AI-generated images"
          />


          <StatCard
            title="Web Searches"
            value={stats.web_searches}
            icon={Search}
            description="Web-grounded requests"
          />


          <StatCard
            title="Uploaded Files"
            value={stats.uploads}
            icon={Upload}
            description="User file uploads"
          />


          <StatCard
            title="History Records"
            value={stats.history}
            icon={FileText}
            description="Stored activity records"
          />

        </section>


        {/* ===================================================
            SECOND ROW
        =================================================== */}

        <section className="admin-dashboard-grid">


          {/* =================================================
              ACTIVITY SUMMARY
          ================================================= */}

          <div className="admin-panel">

            <div className="admin-panel-header">

              <div>

                <h2>
                  Activity Summary
                </h2>

                <p>
                  Current application usage
                </p>

              </div>

              <BarChart3 size={20} />

            </div>


            <div className="admin-activity-list">

              <ActivityBar
                label="AI Comparisons"
                value={stats.comparisons}
                total={stats.history}
              />

              <ActivityBar
                label="Individual Chats"
                value={stats.chats}
                total={stats.history}
              />

              <ActivityBar
                label="Generated Images"
                value={stats.images}
                total={
                  Math.max(
                    stats.history,
                    stats.images
                  )
                }
              />

              <ActivityBar
                label="Web Searches"
                value={stats.web_searches}
                total={stats.history}
              />

              <ActivityBar
                label="Uploads"
                value={stats.uploads}
                total={
                  Math.max(
                    stats.history,
                    stats.uploads
                  )
                }
              />

            </div>

          </div>


          {/* =================================================
              SYSTEM HEALTH
          ================================================= */}

          <div className="admin-panel">

            <div className="admin-panel-header">

              <div>

                <h2>
                  System Health
                </h2>

                <p>
                  Backend service availability
                </p>

              </div>

              <Gauge size={20} />

            </div>


            <div className="admin-health-list">

              <HealthRow
                label="FastAPI Backend"
                service={
                  services.backend
                }
                icon={Server}
              />

              <HealthRow
                label="MongoDB"
                service={
                  services.database
                }
                icon={Database}
              />

              <HealthRow
                label="Gemini"
                service={
                  services.gemini
                }
                icon={Bot}
              />

              <HealthRow
                label="OpenRouter"
                service={
                  services.openrouter
                }
                icon={Bot}
              />

              <HealthRow
                label="DeepSeek"
                service={
                  services.deepseek
                }
                icon={Bot}
              />

              <HealthRow
                label="Qwen"
                service={
                  services.qwen
                }
                icon={Bot}
              />

              <HealthRow
                label="Vision AI"
                service={
                  services.vision
                }
                icon={Image}
              />

              <HealthRow
                label="Image Generation"
                service={
                  services.image_generation
                }
                icon={Image}
              />

              <HealthRow
                label="Web Search"
                service={
                  services.web_search
                }
                icon={Search}
              />

              <HealthRow
                label="Document Analysis"
                service={
                  services.document_analysis
                }
                icon={FileText}
              />

            </div>

          </div>

        </section>

      </>
    );
  };



  // ==========================================================
  // USERS API
  // ==========================================================
  const loadUsers = useCallback(
    async ({
      page = 1,
      search = userSearch,
      role = roleFilter,
      accountStatus = statusFilter,
    } = {}) => {
      setUsersLoading(true);
      setUsersError("");

      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "20");

        if (search.trim()) params.set("search", search.trim());
        if (role !== "all") params.set("role", role);
        if (accountStatus !== "all") {
          params.set("status_filter", accountStatus);
        }

        const data = await adminRequest(
          `/admin/users?${params.toString()}`
        );

        setUsers(Array.isArray(data?.users) ? data.users : []);
        setUserPagination({
          page: data?.pagination?.page ?? page,
          limit: data?.pagination?.limit ?? 20,
          total: data?.pagination?.total ?? 0,
          total_pages: data?.pagination?.total_pages ?? 0,
          has_previous: Boolean(data?.pagination?.has_previous),
          has_next: Boolean(data?.pagination?.has_next),
        });
        setUserPage(page);
      } catch (requestError) {
        console.error("Unable to load users:", requestError);
        setUsersError(
          requestError?.message || "Unable to load users."
        );
      } finally {
        setUsersLoading(false);
      }
    },
    [adminRequest, userSearch, roleFilter, statusFilter]
  );

  useEffect(() => {
    if (activeSection === "users") {
      loadUsers({ page: 1 });
    }
  }, [activeSection, loadUsers]);

  const handleRoleChange = async (user, newRole) => {
    if (!user?.id || user.role === newRole) return;

    if (
      !window.confirm(
        `Change ${user.email || user.name || "this user"} to ${newRole}?`
      )
    ) return;

    setUserActionId(user.id);
    try {
      await adminRequest(`/admin/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      await loadUsers({ page: userPage });
      await loadAdminOverview({ manualRefresh: true });
    } catch (requestError) {
      window.alert(
        requestError?.message || "Unable to change user role."
      );
    } finally {
      setUserActionId(null);
    }
  };

  const handleStatusChange = async (user) => {
    if (!user?.id) return;

    const active = user.is_active !== false;
    const nextStatus = !active;
    const action = nextStatus ? "enable" : "disable";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${
          user.email || user.name || "this user"
        }?`
      )
    ) return;

    setUserActionId(user.id);
    try {
      await adminRequest(`/admin/users/${user.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextStatus }),
      });
      await loadUsers({ page: userPage });
      await loadAdminOverview({ manualRefresh: true });
    } catch (requestError) {
      window.alert(
        requestError?.message || `Unable to ${action} user.`
      );
    } finally {
      setUserActionId(null);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!user?.id) return;

    if (
      !window.confirm(
        `Permanently delete ${
          user.email || user.name || "this user"
        }?\n\nThis action cannot be undone.`
      )
    ) return;

    setUserActionId(user.id);
    try {
      await adminRequest(`/admin/users/${user.id}`, {
        method: "DELETE",
      });

      const nextPage =
        users.length === 1 && userPage > 1 ? userPage - 1 : userPage;

      await loadUsers({ page: nextPage });
      await loadAdminOverview({ manualRefresh: true });
    } catch (requestError) {
      window.alert(
        requestError?.message || "Unable to delete user."
      );
    } finally {
      setUserActionId(null);
    }
  };

  // ==========================================================
  // USERS MODULE
  // ==========================================================
  const renderUsers = () => (
    <section className="admin-users-page">
      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">USER MANAGEMENT</span>
          <h1>Users</h1>
          <p>Manage registered accounts, roles and account access.</p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          disabled={usersLoading}
          onClick={() => loadUsers({ page: userPage })}
        >
          <RefreshCw
            size={17}
            className={usersLoading ? "admin-spin" : ""}
          />
          {usersLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="admin-users-toolbar">
        <div className="admin-user-search">
          <Search size={17} />
          <input
            type="text"
            value={userSearch}
            placeholder="Search name or email..."
            onChange={(event) => setUserSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") loadUsers({ page: 1 });
            }}
          />
        </div>

        <select
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="all">All roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All accounts</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>

        <button
          type="button"
          className="admin-filter-button"
          onClick={() => loadUsers({ page: 1 })}
        >
          Apply
        </button>
      </div>

      <div className="admin-users-summary">
        <Users size={16} />
        <span>{formatNumber(userPagination.total)} registered users</span>
      </div>

      {usersError && (
        <div className="admin-error">
          <ShieldCheck size={20} />
          <div>
            <strong>Users API</strong>
            <span>{usersError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadUsers({ page: userPage })}
          >
            Retry
          </button>
        </div>
      )}

      <div className="admin-users-table-card">
        <div className="admin-users-table-scroll">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Verified</th>
                <th>Provider</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {usersLoading ? (
                <tr>
                  <td colSpan="7" className="admin-table-message">
                    <RefreshCw size={20} className="admin-spin" /> Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="7" className="admin-table-message">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const busy = userActionId === user.id;
                  const active = user.is_active !== false;

                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="admin-user-cell">
                          <div className="admin-user-avatar">
                            {String(user.name || user.email || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div>
                            <strong>{user.name || "Unnamed User"}</strong>
                            <span>{user.email || "No email"}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={
                            user.role === "admin"
                              ? "admin-role-badge admin-role-admin"
                              : "admin-role-badge"
                          }
                        >
                          {user.role === "admin" ? "Admin" : "User"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            active
                              ? "admin-account-status active"
                              : "admin-account-status disabled"
                          }
                        >
                          {active ? "Active" : "Disabled"}
                        </span>
                      </td>

                      <td>{user.email_verified ? "Yes" : "No"}</td>

                      <td>
                        <span className="admin-provider">
                          {user.auth_provider || "local"}
                        </span>
                      </td>

                      <td>
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <div className="admin-user-actions">
                          <button
                            type="button"
                            disabled={busy}
                            title={
                              user.role === "admin"
                                ? "Change to User"
                                : "Make Admin"
                            }
                            onClick={() =>
                              handleRoleChange(
                                user,
                                user.role === "admin" ? "user" : "admin"
                              )
                            }
                          >
                            <UserCog size={16} />
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            title={active ? "Disable User" : "Enable User"}
                            onClick={() => handleStatusChange(user)}
                          >
                            {active ? (
                              <UserMinus size={16} />
                            ) : (
                              <UserCheck size={16} />
                            )}
                          </button>

                          <button
                            type="button"
                            className="admin-delete-user"
                            disabled={busy}
                            title="Delete User"
                            onClick={() => handleDeleteUser(user)}
                          >
                            {busy ? (
                              <RefreshCw size={16} className="admin-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <span>
            Page {userPagination.page || 1} of{" "}
            {Math.max(userPagination.total_pages, 1)}
          </span>

          <div>
            <button
              type="button"
              disabled={usersLoading || !userPagination.has_previous}
              onClick={() =>
                loadUsers({ page: Math.max(1, userPage - 1) })
              }
            >
              <ChevronLeft size={16} /> Previous
            </button>

            <button
              type="button"
              disabled={usersLoading || !userPagination.has_next}
              onClick={() => loadUsers({ page: userPage + 1 })}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );


  // ==========================================================
  // AI MODELS API + MODULE
  // ==========================================================
  const loadAIModels = useCallback(async () => {
    setModelsLoading(true);
    setModelsError("");

    try {
      const data = await adminRequest("/admin/models");
      setAiModels(Array.isArray(data?.models) ? data.models : []);
    } catch (requestError) {
      console.error("Unable to load AI models:", requestError);
      setModelsError(requestError?.message || "Unable to load AI models.");
    } finally {
      setModelsLoading(false);
    }
  }, [adminRequest]);

  useEffect(() => {
    if (activeSection === "models") loadAIModels();
  }, [activeSection, loadAIModels]);

  const handleModelStatus = async (model) => {
    if (!model?.id) return;
    const nextEnabled = !model.enabled;
    setModelActionId(model.id);

    try {
      const data = await adminRequest(`/admin/models/${model.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: nextEnabled }),
      });

      setAiModels((current) =>
        current.map((item) =>
          item.id === model.id ? (data?.model || { ...item, enabled: nextEnabled }) : item
        )
      );
    } catch (requestError) {
      window.alert(requestError?.message || "Unable to update model status.");
    } finally {
      setModelActionId(null);
    }
  };

  const handleTestModel = async (model) => {
    if (!model?.id) return;
    setModelActionId(model.id);
    setModelTestResults((current) => ({
      ...current,
      [model.id]: { status: "testing", message: "Testing model..." },
    }));

    try {
      const data = await adminRequest(`/admin/models/${model.id}/test`, { method: "POST" });
      setModelTestResults((current) => ({
        ...current,
        [model.id]: {
          status: "success",
          message: data?.test?.message || "Model test completed successfully.",
          response: data?.test?.response || "",
          responseTime: data?.response_time,
        },
      }));
      await loadAIModels();
    } catch (requestError) {
      setModelTestResults((current) => ({
        ...current,
        [model.id]: { status: "error", message: requestError?.message || "Model test failed." },
      }));
    } finally {
      setModelActionId(null);
    }
  };

  const renderModels = () => (
    <section className="admin-models-page">
      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">AI MODEL MANAGEMENT</span>
          <h1>AI Models</h1>
          <p>Monitor, enable, disable and test configured AI providers.</p>
        </div>
        <button type="button" className="admin-refresh-button" disabled={modelsLoading} onClick={loadAIModels}>
          <RefreshCw size={17} className={modelsLoading ? "admin-spin" : ""} />
          {modelsLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {modelsError && (
        <div className="admin-error">
          <ShieldCheck size={20} />
          <div><strong>AI Models API</strong><span>{modelsError}</span></div>
          <button type="button" onClick={loadAIModels}>Retry</button>
        </div>
      )}

      <div className="admin-model-summary">
        <div><strong>{aiModels.length}</strong><span>Configured models</span></div>
        <div><strong>{aiModels.filter((m) => m.enabled).length}</strong><span>Enabled</span></div>
        <div><strong>{aiModels.filter((m) => m.status === "online").length}</strong><span>Online</span></div>
      </div>

      <div className="admin-model-grid">
        {modelsLoading && aiModels.length === 0 ? (
          <div className="admin-model-empty"><RefreshCw size={20} className="admin-spin" /> Loading AI models...</div>
        ) : aiModels.length === 0 ? (
          <div className="admin-model-empty">No AI models were returned by the backend.</div>
        ) : aiModels.map((model) => {
          const busy = modelActionId === model.id;
          const result = modelTestResults[model.id];
          const status = model.enabled ? (model.available ? "online" : "offline") : "disabled";

          return (
            <article className="admin-model-card" key={model.id}>
              <div className="admin-model-card-top">
                <div className="admin-model-icon">{model.type === "image" ? <Image size={22} /> : <Bot size={22} />}</div>
                <div className={`admin-model-state ${status}`}><span />{status === "online" ? "Online" : status === "disabled" ? "Disabled" : "Offline"}</div>
              </div>

              <h2>{model.name}</h2>
              <p className="admin-model-provider">{model.provider} · {model.type === "image" ? "Image" : "Text"}</p>
              <code className="admin-model-id">{model.model}</code>

              <div className="admin-model-meta">
                <span>Runtime</span><strong>{model.available ? "Available" : "Unavailable"}</strong>
                <span>Admin state</span><strong>{model.enabled ? "Enabled" : "Disabled"}</strong>
              </div>

              {result && (
                <div className={`admin-model-test-result ${result.status}`}>
                  <strong>{result.status === "testing" ? "Testing" : result.status === "success" ? "Test passed" : "Test failed"}</strong>
                  <span>{result.message}</span>
                  {result.responseTime != null && <span>Response time: {result.responseTime}s</span>}
                  {result.response && <small>{result.response}</small>}
                </div>
              )}

              <div className="admin-model-actions">
                <button type="button" className="admin-model-test" disabled={busy || !model.enabled || !model.available} onClick={() => handleTestModel(model)}>
                  {busy && result?.status === "testing" ? <RefreshCw size={16} className="admin-spin" /> : <Activity size={16} />} Test Model
                </button>
                <button type="button" className={model.enabled ? "admin-model-toggle enabled" : "admin-model-toggle"} disabled={busy} onClick={() => handleModelStatus(model)}>
                  <CirclePower size={16} /> {model.enabled ? "Disable" : "Enable"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );

  // ==========================================================
  // MODULE PLACEHOLDER
  // ==========================================================

  const renderModulePlaceholder = () => {

    const Icon =
      currentMenu.icon;


    return (

      <section className="admin-module-placeholder">

        <div className="admin-module-icon">

          <Icon size={31} />

        </div>


        <h1>
          {currentMenu.label}
        </h1>


        <p>
          The {currentMenu.label} admin
          module will be connected to the
          backend in the next development
          step.
        </p>


        <button
          type="button"
          onClick={() =>
            setActiveSection(
              "overview"
            )
          }
        >
          Back to Dashboard
        </button>

      </section>
    );
  };


  // ==========================================================
  // PAGE
  // ==========================================================

  return (

    <div className="admin-app">


      {/* =====================================================
          MOBILE OVERLAY
      ===================================================== */}

      {mobileSidebar && (

        <button
          type="button"
          aria-label="Close sidebar"
          className="admin-mobile-overlay"
          onClick={() =>
            setMobileSidebar(false)
          }
        />

      )}


      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <aside
        className={[
          "admin-sidebar",

          sidebarCollapsed
            ? "admin-sidebar-collapsed"
            : "",

          mobileSidebar
            ? "admin-sidebar-mobile-open"
            : "",
        ].join(" ")}
      >

        <div className="admin-sidebar-header">

          <div className="admin-logo">

            <div className="admin-logo-icon">

              <ShieldCheck size={21} />

            </div>


            {!sidebarCollapsed && (

              <div>

                <strong>
                  AI Comparator
                </strong>

                <span>
                  Admin Panel
                </span>

              </div>

            )}

          </div>


          <button
            type="button"
            className="admin-mobile-close"
            aria-label="Close menu"
            onClick={() =>
              setMobileSidebar(false)
            }
          >

            <X size={20} />

          </button>

        </div>


        {/* NAVIGATION */}

        <nav className="admin-navigation">

          {menuItems.map(
            (item) => {

              const Icon =
                item.icon;


              return (

                <button
                  type="button"
                  key={item.id}
                  title={
                    sidebarCollapsed
                      ? item.label
                      : undefined
                  }
                  className={
                    activeSection ===
                    item.id
                      ? "admin-nav-item active"
                      : "admin-nav-item"
                  }
                  onClick={() =>
                    selectSection(
                      item.id
                    )
                  }
                >

                  <Icon size={19} />


                  {!sidebarCollapsed && (

                    <span>
                      {item.label}
                    </span>

                  )}

                </button>

              );
            }
          )}

        </nav>


        {/* SIDEBAR FOOTER */}

        <div className="admin-sidebar-footer">

          <button
            type="button"
            className="admin-nav-item admin-logout"
            onClick={handleLogout}
          >

            <LogOut size={19} />

            {!sidebarCollapsed && (
              <span>
                Logout
              </span>
            )}

          </button>


          <button
            type="button"
            className="admin-collapse-button"
            onClick={() =>
              setSidebarCollapsed(
                (value) =>
                  !value
              )
            }
          >

            {sidebarCollapsed ? (

              <ChevronRight
                size={18}
              />

            ) : (

              <>

                <ChevronLeft
                  size={18}
                />

                <span>
                  Collapse
                </span>

              </>

            )}

          </button>

        </div>

      </aside>


      {/* =====================================================
          MAIN
      ===================================================== */}

      <main
        className={
          sidebarCollapsed
            ? "admin-main admin-main-expanded"
            : "admin-main"
        }
      >


        {/* ===================================================
            TOP BAR
        =================================================== */}

        <header className="admin-topbar">

          <div className="admin-topbar-left">

            <button
              type="button"
              className="admin-menu-button"
              aria-label="Open menu"
              onClick={() =>
                setMobileSidebar(true)
              }
            >

              <Menu size={21} />

            </button>


            <div>

              <h2>
                {currentMenu.label}
              </h2>

              <span>
                Multi-AI Response Comparator
              </span>

            </div>

          </div>


          <div className="admin-profile">

            <div className="admin-avatar">

              {String(
                adminProfile?.name ||
                adminProfile?.email ||
                "A"
              )
                .charAt(0)
                .toUpperCase()}

            </div>


            <div className="admin-profile-text">

              <strong>
                {adminProfile?.name ||
                  "Administrator"}
              </strong>

              <span>
                {adminProfile?.email ||
                  "Admin"}
              </span>

            </div>

          </div>

        </header>


        {/* ===================================================
            CONTENT
        =================================================== */}

        <div className="admin-content">

          {activeSection === "overview"
              ? renderOverview()
              : activeSection === "users"
                ? renderUsers()
                : activeSection === "models"
                  ? renderModels()
                  : renderModulePlaceholder()}

        </div>

      </main>


      {/* =====================================================
          STYLES
      ===================================================== */}

      <style>{`

        * {
          box-sizing: border-box;
        }


        .admin-app {
          height: 100vh;
          min-height: 100vh;
          overflow: hidden;

          background: #f7f8fa;
          color: #171717;

          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
        }


        .admin-app button {
          font: inherit;
        }


        /* ==================================================
           SIDEBAR
        ================================================== */

        .admin-sidebar {
          position: fixed;

          inset:
            0
            auto
            0
            0;

          z-index: 50;

          width: 250px;

          display: flex;
          flex-direction: column;

          background: #111827;
          color: #ffffff;

          transition:
            width 180ms ease,
            transform 180ms ease;
        }


        .admin-sidebar-collapsed {
          width: 76px;
        }


        .admin-sidebar-header {
          min-height: 72px;

          padding:
            0
            18px;

          display: flex;
          align-items: center;
          justify-content:
            space-between;

          border-bottom:
            1px solid
            rgba(
              255,
              255,
              255,
              0.08
            );
        }


        .admin-logo {
          display: flex;
          align-items: center;

          gap: 11px;

          min-width: 0;
        }


        .admin-logo-icon {
          width: 38px;
          height: 38px;

          flex: 0 0 auto;

          display: grid;
          place-items: center;

          border-radius: 11px;

          background: #2563eb;
        }


        .admin-logo strong,
        .admin-logo span {
          display: block;

          white-space: nowrap;
        }


        .admin-logo strong {
          font-size: 14px;
        }


        .admin-logo span {
          margin-top: 2px;

          color: #9ca3af;

          font-size: 11px;
        }


        .admin-navigation {
          flex: 1;

          padding:
            14px
            10px;

          overflow-y: auto;
        }


        .admin-nav-item {
          width: 100%;

          min-height: 43px;

          margin-bottom: 4px;

          padding:
            0
            13px;

          display: flex;
          align-items: center;

          gap: 12px;

          border: 0;
          border-radius: 9px;

          background: transparent;

          color: #aeb6c5;

          cursor: pointer;

          text-align: left;
        }


        .admin-nav-item:hover {
          background:
            rgba(
              255,
              255,
              255,
              0.07
            );

          color: #ffffff;
        }


        .admin-nav-item.active {
          background: #2563eb;

          color: #ffffff;
        }


        .admin-sidebar-collapsed
        .admin-nav-item {
          justify-content: center;

          padding: 0;
        }


        .admin-sidebar-footer {
          padding: 10px;

          border-top:
            1px solid
            rgba(
              255,
              255,
              255,
              0.08
            );
        }


        .admin-logout {
          color: #fca5a5;
        }


        .admin-collapse-button {
          width: 100%;

          min-height: 38px;

          margin-top: 6px;

          display: flex;
          align-items: center;
          justify-content: center;

          gap: 7px;

          border: 0;
          border-radius: 8px;

          background:
            rgba(
              255,
              255,
              255,
              0.05
            );

          color: #9ca3af;

          cursor: pointer;
        }


        .admin-mobile-close {
          display: none;

          border: 0;

          background: transparent;

          color: #ffffff;

          cursor: pointer;
        }


        /* ==================================================
           MAIN
        ================================================== */

        .admin-main {
          height: 100vh;
          min-height: 0;

          margin-left: 250px;

          display: flex;
          flex-direction: column;
          overflow: hidden;

          transition:
            margin-left
            180ms
            ease;
        }


        .admin-main-expanded {
          margin-left: 76px;
        }


        /* ==================================================
           TOP BAR
        ================================================== */

        .admin-topbar {
          position: sticky;

          top: 0;

          z-index: 20;

          min-height: 72px;

          padding:
            0
            28px;

          display: flex;
          align-items: center;
          justify-content:
            space-between;

          background:
            rgba(
              255,
              255,
              255,
              0.94
            );

          backdrop-filter:
            blur(12px);

          border-bottom:
            1px solid
            #e5e7eb;
        }


        .admin-topbar-left {
          display: flex;
          align-items: center;

          gap: 12px;
        }


        .admin-topbar h2 {
          margin: 0;

          font-size: 16px;
        }


        .admin-topbar-left span {
          display: block;

          margin-top: 2px;

          color: #6b7280;

          font-size: 11px;
        }


        .admin-menu-button {
          display: none;

          width: 38px;
          height: 38px;

          border:
            1px solid
            #e5e7eb;

          border-radius: 9px;

          background: #ffffff;

          cursor: pointer;
        }


        .admin-profile {
          display: flex;
          align-items: center;

          gap: 9px;
        }


        .admin-avatar {
          width: 36px;
          height: 36px;

          display: grid;
          place-items: center;

          border-radius: 50%;

          background: #111827;

          color: #ffffff;

          font-size: 13px;
          font-weight: 700;
        }


        .admin-profile-text strong,
        .admin-profile-text span {
          display: block;
        }


        .admin-profile-text strong {
          max-width: 180px;

          overflow: hidden;

          text-overflow:
            ellipsis;

          white-space: nowrap;

          font-size: 12px;
        }


        .admin-profile-text span {
          max-width: 200px;

          margin-top: 2px;

          overflow: hidden;

          text-overflow:
            ellipsis;

          white-space: nowrap;

          color: #6b7280;

          font-size: 10px;
        }


        /* ==================================================
           CONTENT
        ================================================== */

        .admin-content {
          width: 100%;
          max-width: 1500px;

          margin: 0 auto;

          padding: 30px;

          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
        }


        /* ==================================================
           WELCOME
        ================================================== */

        .admin-welcome {
          display: flex;
          align-items: flex-end;
          justify-content:
            space-between;

          gap: 20px;

          margin-bottom: 20px;
        }


        .admin-eyebrow {
          color: #2563eb;

          font-size: 10px;
          font-weight: 800;

          letter-spacing:
            0.11em;
        }


        .admin-welcome h1 {
          margin:
            7px
            0
            5px;

          font-size: 27px;
        }


        .admin-welcome p {
          margin: 0;

          color: #6b7280;

          font-size: 13px;
        }


        .admin-refresh-button {
          height: 40px;

          padding:
            0
            14px;

          display: flex;
          align-items: center;

          gap: 7px;

          border:
            1px solid
            #dbe1e8;

          border-radius: 9px;

          background: #ffffff;

          color: #374151;

          cursor: pointer;
        }


        .admin-refresh-button:hover {
          background: #f9fafb;
        }


        .admin-refresh-button:disabled {
          opacity: 0.6;

          cursor: wait;
        }


        .admin-spin {
          animation:
            adminSpin
            700ms
            linear
            infinite;
        }


        @keyframes adminSpin {
          to {
            transform:
              rotate(360deg);
          }
        }


        /* ==================================================
           ERROR
        ================================================== */

        .admin-error {
          margin-bottom: 16px;

          padding:
            13px
            15px;

          display: flex;
          align-items: center;

          gap: 11px;

          border:
            1px solid
            #fecaca;

          border-radius: 11px;

          background: #fef2f2;

          color: #991b1b;
        }


        .admin-error > div {
          flex: 1;
        }


        .admin-error strong,
        .admin-error span {
          display: block;
        }


        .admin-error strong {
          font-size: 12px;
        }


        .admin-error span {
          margin-top: 2px;

          font-size: 11px;
        }


        .admin-error button {
          padding:
            7px
            11px;

          border: 0;
          border-radius: 7px;

          background: #991b1b;

          color: #ffffff;

          cursor: pointer;
        }


        /* ==================================================
           LAST UPDATED
        ================================================== */

        .admin-last-updated {
          margin-bottom: 17px;

          display: flex;
          align-items: center;

          gap: 6px;

          color: #6b7280;

          font-size: 10px;
        }


        .admin-server-time {
          margin-left: 8px;

          color: #9ca3af;
        }


        /* ==================================================
           STATISTICS
        ================================================== */

        .admin-stats-grid {
          display: grid;

          grid-template-columns:
            repeat(
              4,
              minmax(
                0,
                1fr
              )
            );

          gap: 14px;

          margin-bottom: 20px;
        }


        .admin-stat-card,
        .admin-panel {
          border:
            1px solid
            #e5e7eb;

          border-radius: 13px;

          background: #ffffff;
        }


        .admin-stat-card {
          padding: 17px;
        }


        .admin-stat-top {
          display: flex;
          align-items:
            flex-start;
          justify-content:
            space-between;

          gap: 10px;
        }


        .admin-stat-label {
          margin:
            0
            0
            7px;

          color: #6b7280;

          font-size: 11px;
          font-weight: 600;
        }


        .admin-stat-card h3 {
          margin: 0;

          font-size: 24px;
        }


        .admin-stat-icon {
          width: 38px;
          height: 38px;

          display: grid;
          place-items: center;

          flex: 0 0 auto;

          border-radius: 10px;

          background: #eff6ff;

          color: #2563eb;
        }


        .admin-stat-description {
          margin:
            13px
            0
            0;

          color: #9ca3af;

          font-size: 10px;
        }


        /* ==================================================
           DASHBOARD PANELS
        ================================================== */

        .admin-dashboard-grid {
          display: grid;

          grid-template-columns:
            minmax(
              0,
              1.15fr
            )
            minmax(
              330px,
              0.85fr
            );

          gap: 18px;
        }


        .admin-panel {
          padding: 19px;
        }


        .admin-panel-header {
          display: flex;
          align-items: center;
          justify-content:
            space-between;

          padding-bottom: 14px;

          border-bottom:
            1px solid
            #eef0f3;
        }


        .admin-panel-header h2 {
          margin: 0;

          font-size: 14px;
        }


        .admin-panel-header p {
          margin:
            4px
            0
            0;

          color: #9ca3af;

          font-size: 10px;
        }


        /* ==================================================
           ACTIVITY BARS
        ================================================== */

        .admin-activity-list {
          padding-top: 10px;
        }


        .admin-activity-row {
          padding:
            12px
            2px;
        }


        .admin-activity-info {
          display: flex;
          align-items: center;
          justify-content:
            space-between;

          margin-bottom: 7px;
        }


        .admin-activity-info span {
          color: #4b5563;

          font-size: 10px;
          font-weight: 600;
        }


        .admin-activity-info strong {
          color: #111827;

          font-size: 11px;
        }


        .admin-activity-track {
          width: 100%;
          height: 7px;

          overflow: hidden;

          border-radius: 20px;

          background: #eef2f7;
        }


        .admin-activity-fill {
          height: 100%;

          min-width: 0;

          border-radius: inherit;

          background: #2563eb;

          transition:
            width
            300ms
            ease;
        }


        /* ==================================================
           HEALTH
        ================================================== */

        .admin-health-list {
          padding-top: 6px;
        }


        .admin-health-row {
          padding:
            11px
            2px;

          display: flex;
          align-items: center;
          justify-content:
            space-between;

          gap: 15px;

          border-bottom:
            1px solid
            #f0f1f3;
        }


        .admin-health-row:last-child {
          border-bottom: 0;
        }


        .admin-health-name {
          display: flex;
          align-items: center;

          gap: 9px;
        }


        .admin-health-icon {
          width: 31px;
          height: 31px;

          display: grid;
          place-items: center;

          border-radius: 8px;

          background: #f3f4f6;

          color: #4b5563;
        }


        .admin-health-name strong,
        .admin-health-name span {
          display: block;
        }


        .admin-health-name strong {
          font-size: 11px;
        }


        .admin-health-name span {
          margin-top: 3px;

          color: #9ca3af;

          font-size: 9px;
        }


        .admin-status {
          display: flex;
          align-items: center;

          gap: 6px;

          font-size: 10px;
          font-weight: 700;
        }


        .admin-status-dot {
          width: 7px;
          height: 7px;

          border-radius: 50%;

          background: #9ca3af;
        }


        .admin-status-online {
          color: #15803d;
        }


        .admin-status-online
        .admin-status-dot {
          background: #22c55e;
        }


        .admin-status-offline {
          color: #b91c1c;
        }


        .admin-status-offline
        .admin-status-dot {
          background: #ef4444;
        }


        .admin-status-checking {
          color: #6b7280;
        }



        /* ==================================================
           USERS MANAGEMENT
        ================================================== */
        .admin-users-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 20px;
        }
        .admin-users-heading h1 {
          margin: 7px 0 5px;
          font-size: 27px;
        }
        .admin-users-heading p {
          margin: 0;
          color: #6b7280;
          font-size: 13px;
        }
        .admin-users-toolbar {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px;
          margin-bottom: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #ffffff;
        }
        .admin-user-search {
          min-width: 260px;
          flex: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 11px;
          border: 1px solid #dbe1e8;
          border-radius: 8px;
        }
        .admin-user-search input {
          width: 100%;
          height: 38px;
          border: 0;
          outline: 0;
          background: transparent;
        }
        .admin-users-toolbar select {
          height: 40px;
          padding: 0 10px;
          border: 1px solid #dbe1e8;
          border-radius: 8px;
          background: #ffffff;
        }
        .admin-filter-button {
          height: 40px;
          padding: 0 15px;
          border: 0;
          border-radius: 8px;
          background: #2563eb;
          color: #ffffff;
          cursor: pointer;
        }
        .admin-users-summary {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 12px 2px;
          color: #6b7280;
          font-size: 11px;
        }
        .admin-users-table-card {
          overflow: hidden;
          border: 1px solid #e5e7eb;
          border-radius: 13px;
          background: #ffffff;
        }
        .admin-users-table-scroll {
          overflow-x: auto;
        }
        .admin-users-table {
          width: 100%;
          min-width: 950px;
          border-collapse: collapse;
        }
        .admin-users-table th {
          padding: 12px 14px;
          border-bottom: 1px solid #e5e7eb;
          background: #f9fafb;
          color: #6b7280;
          font-size: 10px;
          font-weight: 700;
          text-align: left;
          text-transform: uppercase;
        }
        .admin-users-table td {
          padding: 13px 14px;
          border-bottom: 1px solid #f0f1f3;
          color: #374151;
          font-size: 11px;
        }
        .admin-users-table tbody tr:last-child td {
          border-bottom: 0;
        }
        .admin-users-table tbody tr:hover {
          background: #fafafa;
        }
        .admin-user-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .admin-user-avatar {
          width: 35px;
          height: 35px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #eff6ff;
          color: #2563eb;
          font-weight: 800;
        }
        .admin-user-cell strong,
        .admin-user-cell span {
          display: block;
        }
        .admin-user-cell strong {
          color: #111827;
          font-size: 11px;
        }
        .admin-user-cell span {
          max-width: 230px;
          margin-top: 3px;
          overflow: hidden;
          color: #9ca3af;
          font-size: 9px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .admin-role-badge,
        .admin-account-status,
        .admin-provider {
          display: inline-flex;
          align-items: center;
          padding: 4px 8px;
          border-radius: 20px;
          font-size: 9px;
          font-weight: 700;
        }
        .admin-role-badge {
          background: #f3f4f6;
          color: #4b5563;
        }
        .admin-role-admin {
          background: #eff6ff;
          color: #1d4ed8;
        }
        .admin-account-status.active {
          background: #f0fdf4;
          color: #15803d;
        }
        .admin-account-status.disabled {
          background: #fef2f2;
          color: #b91c1c;
        }
        .admin-provider {
          background: #f9fafb;
          color: #6b7280;
          text-transform: capitalize;
        }
        .admin-user-actions {
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .admin-user-actions button {
          width: 32px;
          height: 32px;
          display: grid;
          place-items: center;
          border: 1px solid #e5e7eb;
          border-radius: 7px;
          background: #ffffff;
          color: #4b5563;
          cursor: pointer;
        }
        .admin-user-actions button:hover:not(:disabled) {
          border-color: #bfdbfe;
          background: #eff6ff;
          color: #2563eb;
        }
        .admin-user-actions button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .admin-user-actions .admin-delete-user {
          color: #dc2626;
        }
        .admin-user-actions .admin-delete-user:hover:not(:disabled) {
          border-color: #fecaca;
          background: #fef2f2;
          color: #b91c1c;
        }
        .admin-table-message {
          height: 180px;
          text-align: center !important;
          color: #9ca3af !important;
        }
        .admin-table-message svg {
          margin-right: 8px;
          vertical-align: middle;
        }
        .admin-pagination {
          min-height: 58px;
          padding: 10px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-top: 1px solid #e5e7eb;
        }
        .admin-pagination > span {
          color: #6b7280;
          font-size: 10px;
        }
        .admin-pagination > div {
          display: flex;
          gap: 7px;
        }
        .admin-pagination button {
          height: 34px;
          padding: 0 10px;
          display: flex;
          align-items: center;
          gap: 4px;
          border: 1px solid #e5e7eb;
          border-radius: 7px;
          background: #ffffff;
          color: #374151;
          font-size: 10px;
          cursor: pointer;
        }
        .admin-pagination button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        /* ==================================================
           AI MODELS
        ================================================== */
        .admin-models-page { width: 100%; }
        .admin-model-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
        .admin-model-summary > div { padding: 15px 17px; border: 1px solid #e5e7eb; border-radius: 11px; background: #fff; }
        .admin-model-summary strong, .admin-model-summary span { display: block; }
        .admin-model-summary strong { font-size: 21px; }
        .admin-model-summary span { margin-top: 3px; color: #6b7280; font-size: 10px; }
        .admin-model-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        .admin-model-card { padding: 19px; border: 1px solid #e5e7eb; border-radius: 13px; background: #fff; }
        .admin-model-card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .admin-model-icon { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 11px; background: #eff6ff; color: #2563eb; }
        .admin-model-state { display: flex; align-items: center; gap: 6px; font-size: 10px; font-weight: 700; text-transform: uppercase; }
        .admin-model-state span { width: 7px; height: 7px; border-radius: 50%; background: #9ca3af; }
        .admin-model-state.online { color: #15803d; } .admin-model-state.online span { background: #22c55e; }
        .admin-model-state.offline { color: #b91c1c; } .admin-model-state.offline span { background: #ef4444; }
        .admin-model-state.disabled { color: #6b7280; }
        .admin-model-card h2 { margin: 14px 0 3px; font-size: 17px; }
        .admin-model-provider { margin: 0 0 11px; color: #6b7280; font-size: 11px; }
        .admin-model-id { display: block; padding: 9px 10px; overflow-wrap: anywhere; border-radius: 8px; background: #f3f4f6; color: #374151; font-size: 10px; }
        .admin-model-meta { display: grid; grid-template-columns: 1fr auto; gap: 7px 12px; margin-top: 14px; font-size: 10px; }
        .admin-model-meta span { color: #6b7280; } .admin-model-meta strong { font-weight: 700; }
        .admin-model-test-result { margin-top: 14px; padding: 10px 11px; border-radius: 8px; background: #f3f4f6; font-size: 10px; }
        .admin-model-test-result.success { background: #f0fdf4; color: #166534; }
        .admin-model-test-result.error { background: #fef2f2; color: #991b1b; }
        .admin-model-test-result strong, .admin-model-test-result span, .admin-model-test-result small { display: block; }
        .admin-model-test-result span, .admin-model-test-result small { margin-top: 4px; overflow-wrap: anywhere; }
        .admin-model-actions { display: flex; gap: 8px; margin-top: 16px; }
        .admin-model-actions button { min-height: 37px; padding: 0 12px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid #dbe1e8; border-radius: 8px; background: #fff; color: #374151; font-size: 10px; font-weight: 700; cursor: pointer; }
        .admin-model-actions button:disabled { opacity: .45; cursor: not-allowed; }
        .admin-model-test { flex: 1; }
        .admin-model-toggle.enabled { color: #b91c1c; border-color: #fecaca; }
        .admin-model-empty { grid-column: 1 / -1; min-height: 180px; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px dashed #d1d5db; border-radius: 13px; color: #6b7280; background: #fff; font-size: 12px; }
        @media (max-width: 900px) { .admin-model-grid { grid-template-columns: 1fr; } }
        @media (max-width: 600px) { .admin-model-summary { grid-template-columns: 1fr; } .admin-model-actions { flex-direction: column; } }

        /* ==================================================
           MODULE PLACEHOLDER
        ================================================== */

        .admin-module-placeholder {
          min-height:
            calc(
              100vh -
              160px
            );

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content:
            center;

          text-align: center;
        }


        .admin-module-icon {
          width: 66px;
          height: 66px;

          display: grid;
          place-items: center;

          border-radius: 18px;

          background: #eff6ff;

          color: #2563eb;
        }


        .admin-module-placeholder h1 {
          margin:
            16px
            0
            6px;

          font-size: 22px;
        }


        .admin-module-placeholder p {
          max-width: 430px;

          margin: 0;

          color: #6b7280;

          font-size: 12px;

          line-height: 1.6;
        }


        .admin-module-placeholder button {
          margin-top: 18px;

          padding:
            9px
            13px;

          border: 0;
          border-radius: 8px;

          background: #2563eb;

          color: #ffffff;

          cursor: pointer;
        }


        .admin-mobile-overlay {
          display: none;
        }


        /* ==================================================
           RESPONSIVE
        ================================================== */

        @media (
          max-width: 1200px
        ) {

          .admin-stats-grid {
            grid-template-columns:
              repeat(
                2,
                minmax(
                  0,
                  1fr
                )
              );
          }

        }


        @media (
          max-width: 900px
        ) {

          .admin-users-heading {
            align-items: flex-start;
            flex-direction: column;
          }
          .admin-users-toolbar {
            align-items: stretch;
            flex-direction: column;
          }
          .admin-user-search {
            min-width: 0;
          }
          .admin-sidebar {
            width: 250px;

            transform:
              translateX(-100%);
          }


          .admin-sidebar-mobile-open {
            transform:
              translateX(0);
          }


          .admin-sidebar-collapsed {
            width: 250px;
          }


          .admin-sidebar-collapsed
          .admin-nav-item {
            justify-content:
              flex-start;

            padding:
              0
              13px;
          }


          .admin-main,
          .admin-main-expanded {
            margin-left: 0;
          }


          .admin-menu-button,
          .admin-mobile-close {
            display: grid;
            place-items: center;
          }


          .admin-collapse-button {
            display: none;
          }


          .admin-mobile-overlay {
            position: fixed;

            inset: 0;

            z-index: 40;

            display: block;

            border: 0;

            background:
              rgba(
                0,
                0,
                0,
                0.35
              );
          }


          .admin-dashboard-grid {
            grid-template-columns:
              1fr;
          }

        }


        @media (
          max-width: 700px
        ) {

          .admin-content {
            padding:
              20px
              14px;
          }


          .admin-topbar {
            padding:
              0
              14px;
          }


          .admin-profile-text {
            display: none;
          }


          .admin-welcome {
            align-items:
              flex-start;

            flex-direction:
              column;
          }


          .admin-stats-grid {
            grid-template-columns:
              repeat(
                2,
                minmax(
                  0,
                  1fr
                )
              );
          }


          .admin-server-time {
            display: none;
          }

        }


        @media (
          max-width: 480px
        ) {

          .admin-stats-grid {
            grid-template-columns:
              1fr;
          }


          .admin-topbar-left
          > div:last-child
          span {
            display: none;
          }

        }

      `}</style>

    </div>
  );
}


// ============================================================
// ACTIVITY BAR
// ============================================================

function ActivityBar({
  label,
  value,
  total,
}) {

  const numericValue =
    Math.max(
      0,
      Number(value) || 0
    );


  const numericTotal =
    Math.max(
      0,
      Number(total) || 0
    );


  let percentage = 0;


  if (numericTotal > 0) {

    percentage =
      Math.min(
        100,
        Math.max(
          0,
          (
            numericValue /
            numericTotal
          ) * 100
        )
      );

  }


  return (

    <div className="admin-activity-row">

      <div className="admin-activity-info">

        <span>
          {label}
        </span>

        <strong>
          {formatNumber(
            numericValue
          )}
        </strong>

      </div>


      <div className="admin-activity-track">

        <div
          className="admin-activity-fill"
          style={{
            width:
              `${percentage}%`,
          }}
        />

      </div>

    </div>
  );
}


export default AdminDashboard;