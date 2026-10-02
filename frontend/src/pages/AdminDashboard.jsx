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
  // CONVERSATIONS STATE
  // ==========================================================
  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [conversationsError, setConversationsError] = useState("");
  const [conversationSearch, setConversationSearch] = useState("");
  const [conversationType, setConversationType] = useState("all");
  const [conversationMode, setConversationMode] = useState("all");
  const [conversationModel, setConversationModel] = useState("all");
  const [conversationPage, setConversationPage] = useState(1);
  const [conversationActionId, setConversationActionId] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [conversationDetailLoading, setConversationDetailLoading] = useState(false);
  const [conversationStats, setConversationStats] = useState({ total: 0, comparisons: 0, chats: 0, successful: 0 });
  const [conversationPagination, setConversationPagination] = useState({ page: 1, limit: 20, total: 0, total_pages: 0, has_previous: false, has_next: false });

  // ==========================================================
  // IMAGE MANAGEMENT STATE
  // ==========================================================
  const [adminImages, setAdminImages] = useState([]);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [imagesError, setImagesError] = useState("");
  const [imageSearch, setImageSearch] = useState("");
  const [imagePage, setImagePage] = useState(1);
  const [imageActionId, setImageActionId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePagination, setImagePagination] = useState({
    page: 1, limit: 12, total: 0, total_pages: 0,
    has_previous: false, has_next: false,
  });

  // ==========================================================
  // WEB SEARCH STATE
  // ==========================================================
  const [webSearches, setWebSearches] = useState([]);
  const [webSearchLoading, setWebSearchLoading] = useState(false);
  const [webSearchError, setWebSearchError] = useState("");
  const [webSearchQuery, setWebSearchQuery] = useState("");
  const [webSearchProvider, setWebSearchProvider] = useState("all");
  const [webSearchStatus, setWebSearchStatus] = useState("all");
  const [webSearchPage, setWebSearchPage] = useState(1);
  const [selectedWebSearch, setSelectedWebSearch] = useState(null);
  const [webSearchDetailLoading, setWebSearchDetailLoading] = useState(false);
  const [webSearchStats, setWebSearchStats] = useState({
    total_searches: 0,
    successful_searches: 0,
    failed_searches: 0,
    other_searches: 0,
    total_results: 0,
    average_results: 0,
    unique_users: 0,
    providers: [],
  });
  const [webSearchPagination, setWebSearchPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0,
    has_previous: false,
    has_next: false,
  });

  // ==========================================================
  // ANALYTICS STATE
  // ==========================================================
  const [analyticsDays, setAnalyticsDays] = useState(30);
  const [analyticsOverview, setAnalyticsOverview] = useState(null);
  const [analyticsActivity, setAnalyticsActivity] = useState([]);
  const [analyticsModels, setAnalyticsModels] = useState([]);
  const [analyticsUsers, setAnalyticsUsers] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsChartMode, setAnalyticsChartMode] = useState("timeline");
  const [analyticsMetric, setAnalyticsMetric] = useState("interactions");
  const [analyticsPieMetric, setAnalyticsPieMetric] = useState("activity");
  const [analyticsTopModels, setAnalyticsTopModels] = useState(5);
  const [analyticsShowValues, setAnalyticsShowValues] = useState(true);

  // ==========================================================
  // SYSTEM HEALTH STATE
  // ==========================================================
  const [systemHealth, setSystemHealth] = useState(null);
  const [systemHealthHistory, setSystemHealthHistory] = useState([]);
  const [systemHealthLoading, setSystemHealthLoading] = useState(false);
  const [systemHealthError, setSystemHealthError] = useState("");
  const [healthHistoryLimit, setHealthHistoryLimit] = useState(50);

  // ==========================================================
  // REPORTS STATE
  // ==========================================================
  const [reportsDays, setReportsDays] = useState(30);
  const [reportsType, setReportsType] = useState("summary");
  const [reportsSummary, setReportsSummary] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsGenerating, setReportsGenerating] = useState(false);
  const [reportsError, setReportsError] = useState("");
  const [reportsPage, setReportsPage] = useState(1);
  const [reportsPagination, setReportsPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0,
    has_previous: false,
    has_next: false,
  });
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportActionId, setReportActionId] = useState(null);

  // ==========================================================
  // SETTINGS STATE
  // ==========================================================
  const [adminSettings, setAdminSettings] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsResetting, setSettingsResetting] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [settingsMessage, setSettingsMessage] = useState("");

  // ==========================================================
  // SETTINGS API + MODULE
  // ==========================================================
  const loadAdminSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const data = await adminRequest("/admin/settings");
      setAdminSettings(data?.settings || null);
    } catch (requestError) {
      console.error("Unable to load admin settings:", requestError);
      setSettingsError(
        requestError?.message || "Unable to load administrator settings."
      );
    } finally {
      setSettingsLoading(false);
    }
  }, [adminRequest]);

  useEffect(() => {
    if (activeSection === "settings") {
      loadAdminSettings();
    }
  }, [activeSection, loadAdminSettings]);

  const updateSettingValue = (section, key, value) => {
    setSettingsMessage("");
    setAdminSettings((current) => ({
      ...(current || {}),
      [section]: {
        ...(current?.[section] || {}),
        [key]: value,
      },
    }));
  };

  const saveAdminSettings = async () => {
    if (!adminSettings) return;

    setSettingsSaving(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const payload = {
        general: adminSettings.general || {},
        ai: adminSettings.ai || {},
        features: adminSettings.features || {},
        security: adminSettings.security || {},
        usage_limits: adminSettings.usage_limits || {},
      };

      const data = await adminRequest("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      setAdminSettings(data?.settings || adminSettings);
      setSettingsMessage(
        data?.message || "Administrator settings saved successfully."
      );
    } catch (requestError) {
      setSettingsError(
        requestError?.message || "Unable to save administrator settings."
      );
    } finally {
      setSettingsSaving(false);
    }
  };

  const resetAdminSettings = async () => {
    if (
      !window.confirm(
        "Reset all administrator settings to their default values?"
      )
    ) {
      return;
    }

    setSettingsResetting(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const data = await adminRequest("/admin/settings/reset", {
        method: "POST",
      });

      setAdminSettings(data?.settings || null);
      setSettingsMessage(
        data?.message || "Administrator settings reset to defaults."
      );
    } catch (requestError) {
      setSettingsError(
        requestError?.message || "Unable to reset administrator settings."
      );
    } finally {
      setSettingsResetting(false);
    }
  };

  const SettingsToggle = ({ section, settingKey, label, description }) => {
    const enabled = Boolean(adminSettings?.[section]?.[settingKey]);

    return (
      <label className="admin-settings-toggle-row">
        <div>
          <strong>{label}</strong>
          <span>{description}</span>
        </div>

        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) =>
            updateSettingValue(section, settingKey, event.target.checked)
          }
        />

        <span className="admin-settings-switch" aria-hidden="true">
          <span />
        </span>
      </label>
    );
  };

  const renderSettings = () => {
    const settings = adminSettings || {};
    const general = settings.general || {};
    const ai = settings.ai || {};
    const features = settings.features || {};
    const security = settings.security || {};
    const limits = settings.usage_limits || {};

    return (
      <section className="admin-settings-page">
        <div className="admin-users-heading">
          <div>
            <span className="admin-eyebrow">ADMIN CONFIGURATION</span>
            <h1>Settings</h1>
            <p>
              Configure application behavior, AI defaults, security and
              platform usage limits.
            </p>
          </div>

          <div className="admin-settings-heading-actions">
            <button
              type="button"
              className="admin-settings-secondary-button"
              disabled={settingsLoading || settingsResetting || settingsSaving}
              onClick={resetAdminSettings}
            >
              <RefreshCw
                size={16}
                className={settingsResetting ? "admin-spin" : ""}
              />
              {settingsResetting ? "Resetting..." : "Reset Defaults"}
            </button>

            <button
              type="button"
              className="admin-refresh-button"
              disabled={settingsLoading || settingsSaving || settingsResetting}
              onClick={saveAdminSettings}
            >
              <Settings
                size={16}
                className={settingsSaving ? "admin-spin" : ""}
              />
              {settingsSaving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>

        {settingsError && (
          <div className="admin-error">
            <ShieldCheck size={20} />
            <div>
              <strong>Settings API</strong>
              <span>{settingsError}</span>
            </div>
            <button type="button" onClick={loadAdminSettings}>
              Retry
            </button>
          </div>
        )}

        {settingsMessage && (
          <div className="admin-settings-success">
            <ShieldCheck size={18} />
            <span>{settingsMessage}</span>
          </div>
        )}

        {settingsLoading && !adminSettings ? (
          <div className="admin-settings-loading">
            <RefreshCw size={22} className="admin-spin" />
            Loading administrator settings...
          </div>
        ) : (
          <>
            <div className="admin-settings-meta">
              <span>
                Version <strong>{settings.version || 1}</strong>
              </span>
              <span>
                Last updated{" "}
                <strong>
                  {settings.updated_at
                    ? new Date(settings.updated_at).toLocaleString()
                    : "Not saved yet"}
                </strong>
              </span>
              <span>
                Updated by{" "}
                <strong>
                  {settings.updated_by?.name ||
                    settings.updated_by?.email ||
                    "System"}
                </strong>
              </span>
            </div>

            <div className="admin-settings-grid">
              <article className="admin-settings-card">
                <div className="admin-settings-card-header">
                  <div className="admin-settings-card-icon">
                    <Settings size={19} />
                  </div>
                  <div>
                    <h2>General</h2>
                    <p>Core application access and identity.</p>
                  </div>
                </div>

                <label className="admin-settings-field">
                  <span>Application name</span>
                  <input
                    type="text"
                    value={general.application_name || ""}
                    onChange={(event) =>
                      updateSettingValue(
                        "general",
                        "application_name",
                        event.target.value
                      )
                    }
                  />
                </label>

                <SettingsToggle
                  section="general"
                  settingKey="registration_enabled"
                  label="User registration"
                  description="Allow new users to create accounts."
                />

                <SettingsToggle
                  section="general"
                  settingKey="maintenance_mode"
                  label="Maintenance mode"
                  description="Mark the application as under maintenance."
                />
              </article>

              <article className="admin-settings-card">
                <div className="admin-settings-card-header">
                  <div className="admin-settings-card-icon">
                    <Bot size={19} />
                  </div>
                  <div>
                    <h2>AI Configuration</h2>
                    <p>Default behavior for model comparisons.</p>
                  </div>
                </div>

                <label className="admin-settings-field">
                  <span>Default model</span>
                  <input
                    type="text"
                    value={ai.default_model || ""}
                    placeholder="auto"
                    onChange={(event) =>
                      updateSettingValue(
                        "ai",
                        "default_model",
                        event.target.value
                      )
                    }
                  />
                </label>

                <label className="admin-settings-field">
                  <span>Default comparison mode</span>
                  <select
                    value={ai.default_comparison_mode || "balanced"}
                    onChange={(event) =>
                      updateSettingValue(
                        "ai",
                        "default_comparison_mode",
                        event.target.value
                      )
                    }
                  >
                    <option value="balanced">Balanced</option>
                    <option value="fast">Fast</option>
                    <option value="quality">Quality</option>
                  </select>
                </label>

                <label className="admin-settings-field">
                  <span>Maximum models per comparison</span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={ai.max_models_per_comparison ?? 5}
                    onChange={(event) =>
                      updateSettingValue(
                        "ai",
                        "max_models_per_comparison",
                        Number(event.target.value)
                      )
                    }
                  />
                </label>
              </article>

              <article className="admin-settings-card">
                <div className="admin-settings-card-header">
                  <div className="admin-settings-card-icon">
                    <CirclePower size={19} />
                  </div>
                  <div>
                    <h2>Features</h2>
                    <p>Control platform capabilities.</p>
                  </div>
                </div>

                <SettingsToggle
                  section="features"
                  settingKey="web_search"
                  label="Web search"
                  description="Allow web-grounded requests."
                />
                <SettingsToggle
                  section="features"
                  settingKey="image_generation"
                  label="Image generation"
                  description="Allow users to generate AI images."
                />
                <SettingsToggle
                  section="features"
                  settingKey="file_uploads"
                  label="File uploads"
                  description="Allow users to upload supported files."
                />
                <SettingsToggle
                  section="features"
                  settingKey="document_analysis"
                  label="Document analysis"
                  description="Allow AI analysis of uploaded documents."
                />
              </article>

              <article className="admin-settings-card">
                <div className="admin-settings-card-header">
                  <div className="admin-settings-card-icon">
                    <ShieldCheck size={19} />
                  </div>
                  <div>
                    <h2>Security</h2>
                    <p>Authentication and session controls.</p>
                  </div>
                </div>

                <SettingsToggle
                  section="security"
                  settingKey="require_email_verification"
                  label="Require email verification"
                  description="Require verified email before normal access."
                />

                <label className="admin-settings-field">
                  <span>Session timeout (minutes)</span>
                  <input
                    type="number"
                    min="5"
                    max="43200"
                    value={security.session_timeout_minutes ?? 1440}
                    onChange={(event) =>
                      updateSettingValue(
                        "security",
                        "session_timeout_minutes",
                        Number(event.target.value)
                      )
                    }
                  />
                </label>

                <label className="admin-settings-field">
                  <span>Maximum login attempts</span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={security.max_login_attempts ?? 5}
                    onChange={(event) =>
                      updateSettingValue(
                        "security",
                        "max_login_attempts",
                        Number(event.target.value)
                      )
                    }
                  />
                </label>
              </article>

              <article className="admin-settings-card admin-settings-card-wide">
                <div className="admin-settings-card-header">
                  <div className="admin-settings-card-icon">
                    <Gauge size={19} />
                  </div>
                  <div>
                    <h2>Usage Limits</h2>
                    <p>Set daily user limits and upload size restrictions.</p>
                  </div>
                </div>

                <div className="admin-settings-limit-grid">
                  <label className="admin-settings-field">
                    <span>Requests / user / day</span>
                    <input
                      type="number"
                      min="1"
                      max="100000"
                      value={limits.requests_per_user_per_day ?? 100}
                      onChange={(event) =>
                        updateSettingValue(
                          "usage_limits",
                          "requests_per_user_per_day",
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>

                  <label className="admin-settings-field">
                    <span>Uploads / user / day</span>
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      value={limits.uploads_per_user_per_day ?? 20}
                      onChange={(event) =>
                        updateSettingValue(
                          "usage_limits",
                          "uploads_per_user_per_day",
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>

                  <label className="admin-settings-field">
                    <span>Images / user / day</span>
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      value={limits.images_per_user_per_day ?? 20}
                      onChange={(event) =>
                        updateSettingValue(
                          "usage_limits",
                          "images_per_user_per_day",
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>

                  <label className="admin-settings-field">
                    <span>Maximum upload size (MB)</span>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={limits.max_upload_size_mb ?? 20}
                      onChange={(event) =>
                        updateSettingValue(
                          "usage_limits",
                          "max_upload_size_mb",
                          Number(event.target.value)
                        )
                      }
                    />
                  </label>
                </div>
              </article>
            </div>
          </>
        )}
      </section>
    );
  };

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
  // SYSTEM HEALTH API
  // ==========================================================
  const loadSystemHealth = useCallback(async ({ manualRefresh = false } = {}) => {
    setSystemHealthLoading(true);
    setSystemHealthError("");

    try {
      const [healthData, historyData] = await Promise.all([
        adminRequest("/admin/system-health"),
        adminRequest(`/admin/system-health/history?limit=${healthHistoryLimit}`),
      ]);

      setSystemHealth(healthData?.health || healthData || null);
      setSystemHealthHistory(
        Array.isArray(historyData?.history) ? historyData.history : []
      );

      if (manualRefresh) {
        setLastUpdated(new Date());
      }
    } catch (requestError) {
      console.error("Unable to load system health:", requestError);
      setSystemHealthError(
        requestError?.message || "Unable to load system health."
      );
    } finally {
      setSystemHealthLoading(false);
    }
  }, [adminRequest, healthHistoryLimit]);

  useEffect(() => {
    if (activeSection === "health") {
      loadSystemHealth();
    }
  }, [activeSection, loadSystemHealth]);

  // ==========================================================
  // REPORTS API
  // ==========================================================
  const loadReports = useCallback(async ({ page = 1 } = {}) => {
    setReportsLoading(true);
    setReportsError("");

    try {
      const [summaryData, listData] = await Promise.all([
        adminRequest(`/admin/reports/summary?days=${reportsDays}`),
        adminRequest(`/admin/reports?page=${page}&limit=20`),
      ]);

      setReportsSummary(summaryData?.report || null);
      setSavedReports(
        Array.isArray(listData?.reports) ? listData.reports : []
      );

      const pagination = listData?.pagination || {};
      setReportsPagination({
        page: pagination.page ?? page,
        limit: pagination.limit ?? 20,
        total: pagination.total ?? 0,
        total_pages: pagination.total_pages ?? 0,
        has_previous: Boolean(pagination.has_previous),
        has_next: Boolean(pagination.has_next),
      });
      setReportsPage(page);
    } catch (requestError) {
      console.error("Unable to load reports:", requestError);
      setReportsError(
        requestError?.message || "Unable to load reports."
      );
    } finally {
      setReportsLoading(false);
    }
  }, [adminRequest, reportsDays]);

  useEffect(() => {
    if (activeSection === "reports") {
      loadReports({ page: 1 });
    }
  }, [activeSection, loadReports]);

  const generateAdminReport = async () => {
    setReportsGenerating(true);
    setReportsError("");

    try {
      const data = await adminRequest("/admin/reports/generate", {
        method: "POST",
        body: JSON.stringify({
          report_type: reportsType,
          days: reportsDays,
        }),
      });

      setSelectedReport(data?.report || null);
      await loadReports({ page: 1 });
    } catch (requestError) {
      setReportsError(
        requestError?.message || "Unable to generate report."
      );
    } finally {
      setReportsGenerating(false);
    }
  };

  const openAdminReport = async (report) => {
    if (!report?.id) return;

    setReportActionId(report.id);
    try {
      const data = await adminRequest(`/admin/reports/${report.id}`);
      setSelectedReport(data?.report || null);
    } catch (requestError) {
      window.alert(
        requestError?.message || "Unable to load report."
      );
    } finally {
      setReportActionId(null);
    }
  };

  const deleteAdminReport = async (report) => {
    if (!report?.id) return;
    if (!window.confirm(`Delete "${report.title || "this report"}"?`)) return;

    setReportActionId(report.id);
    try {
      await adminRequest(`/admin/reports/${report.id}`, {
        method: "DELETE",
      });
      if (selectedReport?.id === report.id) {
        setSelectedReport(null);
      }
      const nextPage =
        savedReports.length === 1 && reportsPage > 1
          ? reportsPage - 1
          : reportsPage;
      await loadReports({ page: nextPage });
    } catch (requestError) {
      window.alert(
        requestError?.message || "Unable to delete report."
      );
    } finally {
      setReportActionId(null);
    }
  };

  const reportData = (report) =>
    report?.data || report?.summary || {};

  const downloadReportCSV = (report) => {
    const data = reportData(report);
    const rows = [["Section", "Metric", "Value"]];

    Object.entries(data).forEach(([section, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (item && typeof item === "object") {
            Object.entries(item).forEach(([key, cell]) => {
              rows.push([
                `${section} ${index + 1}`,
                key,
                typeof cell === "object" ? JSON.stringify(cell) : cell,
              ]);
            });
          } else {
            rows.push([section, index + 1, value]);
          }
        });
      } else if (value && typeof value === "object") {
        Object.entries(value).forEach(([key, cell]) => {
          rows.push([
            section,
            key,
            typeof cell === "object" ? JSON.stringify(cell) : cell,
          ]);
        });
      } else {
        rows.push([section, "value", value]);
      }
    });

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(report?.title || "admin-report")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const printReportPDF = (report) => {
    const data = reportData(report);
    const popup = window.open("", "_blank", "width=900,height=700");
    if (!popup) {
      window.alert("Allow pop-ups to export the report as PDF.");
      return;
    }

    const escapeHtml = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const sections = Object.entries(data)
      .map(([section, value]) => {
        const body =
          value && typeof value === "object"
            ? `<pre>${escapeHtml(JSON.stringify(value, null, 2))}</pre>`
            : `<p>${escapeHtml(value)}</p>`;
        return `<section><h2>${escapeHtml(section.replace(/_/g, " "))}</h2>${body}</section>`;
      })
      .join("");

    popup.document.write(`<!doctype html>
<html>
<head>
<title>${escapeHtml(report?.title || "Admin Report")}</title>
<style>
body{font-family:Arial,sans-serif;margin:36px;color:#111827}
h1{margin-bottom:4px}h2{text-transform:capitalize;border-bottom:1px solid #e5e7eb;padding-bottom:8px}
.meta{color:#6b7280;margin-bottom:28px}section{margin:24px 0}
pre{white-space:pre-wrap;background:#f8fafc;padding:16px;border:1px solid #e5e7eb;border-radius:8px}
</style>
</head>
<body>
<h1>${escapeHtml(report?.title || "Admin Report")}</h1>
<div class="meta">${escapeHtml(report?.report_type || "summary")} · ${escapeHtml(report?.days || reportsDays)} days</div>
${sections}
</body>
</html>`);
    popup.document.close();
    popup.focus();
    setTimeout(() => popup.print(), 250);
  };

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
  // CONVERSATIONS API + MODULE
  // ==========================================================
  const loadConversationStats = useCallback(async () => {
    try {
      const data = await adminRequest("/admin/conversations/stats");
      const source = data?.stats || data || {};
      setConversationStats({
        total: source.total ?? source.total_conversations ?? 0,
        comparisons: source.comparisons ?? source.comparison ?? 0,
        chats: source.chats ?? source.chat ?? source.individual_chats ?? 0,
        successful: source.successful ?? source.success ?? source.successful_conversations ?? 0,
      });
    } catch (requestError) {
      console.error("Unable to load conversation statistics:", requestError);
    }
  }, [adminRequest]);

  const loadConversations = useCallback(async ({ page = 1 } = {}) => {
    setConversationsLoading(true);
    setConversationsError("");
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "20");
      if (conversationSearch.trim()) params.set("search", conversationSearch.trim());
      if (conversationType !== "all") params.set("type", conversationType);
      if (conversationMode !== "all") params.set("mode", conversationMode);
      if (conversationModel !== "all") params.set("model", conversationModel);

      const data = await adminRequest(`/admin/conversations?${params.toString()}`);
      const rows = data?.conversations || data?.items || data?.history || [];
      const pagination = data?.pagination || {};
      setConversations(Array.isArray(rows) ? rows : []);
      setConversationPagination({
        page: pagination.page ?? page,
        limit: pagination.limit ?? 20,
        total: pagination.total ?? data?.total ?? rows.length,
        total_pages: pagination.total_pages ?? Math.max(1, Math.ceil((data?.total ?? rows.length) / 20)),
        has_previous: Boolean(pagination.has_previous ?? page > 1),
        has_next: Boolean(pagination.has_next ?? (pagination.total_pages ? page < pagination.total_pages : false)),
      });
      setConversationPage(page);
    } catch (requestError) {
      console.error("Unable to load conversations:", requestError);
      setConversationsError(requestError?.message || "Unable to load conversations.");
    } finally {
      setConversationsLoading(false);
    }
  }, [adminRequest, conversationSearch, conversationType, conversationMode, conversationModel]);

  useEffect(() => {
    if (activeSection === "conversations") {
      loadConversations({ page: 1 });
      loadConversationStats();
    }
  }, [activeSection, loadConversations, loadConversationStats]);

  const openConversation = async (conversation) => {
    const id = conversation?.id || conversation?._id;
    if (!id) return;
    setConversationDetailLoading(true);
    try {
      const data = await adminRequest(`/admin/conversations/${id}`);
      setSelectedConversation(data?.conversation || data);
    } catch (requestError) {
      window.alert(requestError?.message || "Unable to load conversation details.");
    } finally {
      setConversationDetailLoading(false);
    }
  };

  const deleteConversation = async (conversation) => {
    const id = conversation?.id || conversation?._id;
    if (!id) return;
    if (!window.confirm("Permanently delete this conversation?\n\nThis action cannot be undone.")) return;
    setConversationActionId(id);
    try {
      await adminRequest(`/admin/conversations/${id}`, { method: "DELETE" });
      if ((selectedConversation?.id || selectedConversation?._id) === id) setSelectedConversation(null);
      const nextPage = conversations.length === 1 && conversationPage > 1 ? conversationPage - 1 : conversationPage;
      await Promise.all([loadConversations({ page: nextPage }), loadConversationStats(), loadAdminOverview({ manualRefresh: true })]);
    } catch (requestError) {
      window.alert(requestError?.message || "Unable to delete conversation.");
    } finally {
      setConversationActionId(null);
    }
  };

  const conversationResponses = (conversation) => Array.isArray(conversation?.responses) ? conversation.responses : [];
  const conversationWinner = (conversation) => {
    const winner =
      conversation?.best_response?.model ??
      conversation?.winner ??
      conversation?.best_model ??
      null;

    if (winner == null || winner === "") {
      return "—";
    }

    if (typeof winner === "string" || typeof winner === "number") {
      return String(winner);
    }

    if (typeof winner === "object") {
      return String(
        winner?.model ??
        winner?.name ??
        winner?.model_id ??
        winner?.label ??
        "—"
      );
    }

    return "—";
  };
  const conversationScore = (conversation) => conversation?.best_response?.overall_score ?? conversation?.overall_score ?? conversation?.score;
  const conversationTime = (conversation) => {
    const values = conversationResponses(conversation).map((r) => Number(r?.response_time)).filter(Number.isFinite);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  };

  const renderConversations = () => (
    <section className="admin-conversations-page">
      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">CONVERSATION MANAGEMENT</span>
          <h1>Conversations</h1>
          <p>Inspect AI comparisons and chats, model results, winners, scores and stored user prompts.</p>
        </div>
        <button type="button" className="admin-refresh-button" disabled={conversationsLoading} onClick={() => { loadConversations({ page: conversationPage }); loadConversationStats(); }}>
          <RefreshCw size={17} className={conversationsLoading ? "admin-spin" : ""} />
          {conversationsLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="admin-conversation-stats">
        <div><MessageSquare size={18}/><span>Total</span><strong>{formatNumber(conversationStats.total || conversationPagination.total)}</strong></div>
        <div><Bot size={18}/><span>Comparisons</span><strong>{formatNumber(conversationStats.comparisons)}</strong></div>
        <div><FileText size={18}/><span>Chats</span><strong>{formatNumber(conversationStats.chats)}</strong></div>
        <div><ShieldCheck size={18}/><span>Successful</span><strong>{formatNumber(conversationStats.successful)}</strong></div>
      </div>

      <div className="admin-conversation-toolbar">
        <div className="admin-user-search">
          <Search size={17}/>
          <input value={conversationSearch} placeholder="Search prompt, user or model..." onChange={(e) => setConversationSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") loadConversations({ page: 1 }); }}/>
        </div>
        <select value={conversationType} onChange={(e) => setConversationType(e.target.value)}><option value="all">All types</option><option value="comparison">Comparison</option><option value="chat">Chat</option></select>
        <select value={conversationMode} onChange={(e) => setConversationMode(e.target.value)}><option value="all">All modes</option><option value="Fast Compare">Fast Compare</option><option value="Deep Compare">Deep Compare</option></select>
        <select value={conversationModel} onChange={(e) => setConversationModel(e.target.value)}><option value="all">All models</option><option value="gemini">Gemini</option><option value="openrouter">OpenRouter</option><option value="deepseek">DeepSeek</option><option value="qwen">Qwen</option></select>
        <button type="button" className="admin-filter-button" onClick={() => loadConversations({ page: 1 })}>Apply</button>
      </div>

      {conversationsError && <div className="admin-error"><ShieldCheck size={20}/><div><strong>Conversations API</strong><span>{conversationsError}</span></div><button type="button" onClick={() => loadConversations({ page: conversationPage })}>Retry</button></div>}

      <div className="admin-conversation-card">
        <div className="admin-users-table-scroll">
          <table className="admin-users-table admin-conversation-table">
            <thead><tr><th>User / Prompt</th><th>Type</th><th>Models</th><th>Winner</th><th>Score</th><th>Avg. Time</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {conversationsLoading ? <tr><td colSpan="8" className="admin-table-message"><RefreshCw size={20} className="admin-spin"/> Loading conversations...</td></tr> : conversations.length === 0 ? <tr><td colSpan="8" className="admin-table-message">No conversations found.</td></tr> : conversations.map((conversation, index) => {
                const id = conversation?.id || conversation?._id || index;
                const responses = conversationResponses(conversation);
                const success = responses.filter((r) => r?.status === "success" || r?.response).length;
                const avg = conversationTime(conversation);
                return <tr key={id}>
                  <td><div className="admin-conversation-prompt"><strong>{conversation?.user?.name || conversation?.user_name || conversation?.user?.email || conversation?.user_email || "User"}</strong><span>{conversation?.prompt || "No prompt"}</span></div></td>
                  <td><span className="admin-role-badge">{conversation?.interaction_type || conversation?.type || "comparison"}</span><small className="admin-conversation-mode">{conversation?.mode || "—"}</small></td>
                  <td><strong>{conversation?.models_compared ?? success}</strong><span className="admin-muted"> / {conversation?.models_requested ?? responses.length}</span></td>
                  <td><strong>{conversationWinner(conversation)}</strong></td>
                  <td>{conversationScore(conversation) != null ? Number(conversationScore(conversation)).toFixed(2) : "—"}</td>
                  <td>{avg != null ? `${avg.toFixed(2)}s` : "—"}</td>
                  <td>{conversation?.created_at ? new Date(conversation.created_at).toLocaleString() : "—"}</td>
                  <td><div className="admin-user-actions"><button type="button" title="View details" onClick={() => openConversation(conversation)} disabled={conversationDetailLoading}><MessageSquare size={16}/></button><button type="button" className="admin-delete-user" title="Delete conversation" onClick={() => deleteConversation(conversation)} disabled={conversationActionId === id}>{conversationActionId === id ? <RefreshCw size={16} className="admin-spin"/> : <Trash2 size={16}/>}</button></div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="admin-pagination"><span>Page {conversationPagination.page || 1} of {Math.max(conversationPagination.total_pages || 1, 1)} · {formatNumber(conversationPagination.total)} records</span><div><button type="button" disabled={conversationsLoading || !conversationPagination.has_previous} onClick={() => loadConversations({ page: Math.max(1, conversationPage - 1) })}><ChevronLeft size={16}/> Previous</button><button type="button" disabled={conversationsLoading || !conversationPagination.has_next} onClick={() => loadConversations({ page: conversationPage + 1 })}>Next <ChevronRight size={16}/></button></div></div>
      </div>

      {selectedConversation && <div className="admin-conversation-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedConversation(null); }}>
        <div className="admin-conversation-modal">
          <div className="admin-conversation-modal-head"><div><span className="admin-eyebrow">CONVERSATION DETAILS</span><h2>{selectedConversation?.interaction_type === "chat" ? "AI Chat" : "AI Comparison"}</h2></div><button type="button" onClick={() => setSelectedConversation(null)}><X size={20}/></button></div>
          <div className="admin-conversation-detail-grid"><div><span>User</span><strong>{selectedConversation?.user?.name || selectedConversation?.user_name || selectedConversation?.user?.email || selectedConversation?.user_email || selectedConversation?.user_id || "—"}</strong></div><div><span>Mode</span><strong>{selectedConversation?.mode || "—"}</strong></div><div><span>Winner</span><strong>{conversationWinner(selectedConversation)}</strong></div><div><span>Created</span><strong>{selectedConversation?.created_at ? new Date(selectedConversation.created_at).toLocaleString() : "—"}</strong></div></div>
          <div className="admin-conversation-prompt-box"><span>Prompt</span><p>{selectedConversation?.prompt || "No prompt stored."}</p></div>
          <div className="admin-response-list">
            {conversationResponses(selectedConversation).length === 0 ? <div className="admin-model-empty">No model responses stored for this conversation.</div> : conversationResponses(selectedConversation).map((response, index) => <article className="admin-response-card" key={`${response?.model_id || response?.model || "model"}-${index}`}><div className="admin-response-head"><div><Bot size={17}/><strong>#{response?.rank || index + 1} {response?.model || response?.model_id || "AI Model"}</strong></div><span className={response?.status === "success" ? "success" : "failed"}>{response?.status || (response?.response ? "success" : "failed")}</span></div><div className="admin-response-metrics"><span>Score <strong>{response?.overall_score != null ? Number(response.overall_score).toFixed(2) : "—"}</strong></span><span>Time <strong>{response?.response_time != null ? `${Number(response.response_time).toFixed(2)}s` : "—"}</strong></span><span>Words <strong>{response?.word_count ?? "—"}</strong></span></div>{response?.scores && <div className="admin-score-chips">{Object.entries(response.scores).map(([key, value]) => <span key={key}>{key.replaceAll("_", " ")}: <strong>{Number.isFinite(Number(value)) ? Number(value).toFixed(2) : String(value)}</strong></span>)}</div>}<div className="admin-response-text">{response?.response || response?.error || "No response content."}</div></article>)}
          </div>
          <div className="admin-conversation-modal-footer"><button type="button" className="admin-delete-conversation-button" onClick={() => deleteConversation(selectedConversation)}><Trash2 size={16}/> Delete Conversation</button><button type="button" className="admin-filter-button" onClick={() => setSelectedConversation(null)}>Close</button></div>
        </div>
      </div>}
    </section>
  );

  // ==========================================================
  // IMAGES API + MODULE
  // ==========================================================
  const normalizeAdminImageUrl = (value) => {
    if (!value) return "";
    const url = String(value);
    if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
      return url;
    }
    return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
  };

  const getAdminImageId = (item) =>
    String(item?.id || item?._id || item?.image_id || "");

  const getAdminImageUrl = (item) =>
    normalizeAdminImageUrl(
      item?.image_url || item?.url || item?.file_url || item?.path
    );

  const getAdminImagePrompt = (item) =>
    String(item?.prompt || item?.description || item?.input || "No prompt stored.");

  const getAdminImageUser = (item) =>
    String(
      item?.user?.name ||
      item?.user_name ||
      item?.user?.email ||
      item?.user_email ||
      item?.user_id ||
      "Unknown user"
    );

  const getAdminImageModel = (item) =>
    String(item?.model || item?.model_name || item?.provider || "Image model");

  const loadAdminImages = useCallback(
    async ({ page = 1 } = {}) => {
      setImagesLoading(true);
      setImagesError("");

      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "12");

        if (imageSearch.trim()) {
          params.set("search", imageSearch.trim());
        }

        const data = await adminRequest(
          `/admin/images?${params.toString()}`
        );

        const rows =
          data?.images ||
          data?.items ||
          data?.image_history ||
          [];

        const pagination = data?.pagination || {};

        setAdminImages(
          Array.isArray(rows) ? rows : []
        );

        setImagePagination({
          page: pagination.page ?? page,
          limit: pagination.limit ?? 12,
          total:
            pagination.total ??
            data?.total ??
            rows.length,
          total_pages:
            pagination.total_pages ??
            Math.max(
              1,
              Math.ceil(
                (data?.total ?? rows.length) / 12
              )
            ),
          has_previous: Boolean(
            pagination.has_previous ??
            page > 1
          ),
          has_next: Boolean(
            pagination.has_next ??
            (
              pagination.total_pages
                ? page < pagination.total_pages
                : false
            )
          ),
        });

        setImagePage(page);
      } catch (requestError) {
        console.error(
          "Unable to load admin images:",
          requestError
        );

        setImagesError(
          requestError?.message ||
          "Unable to load generated images."
        );
      } finally {
        setImagesLoading(false);
      }
    },
    [adminRequest, imageSearch]
  );

  useEffect(() => {
    if (activeSection === "images") {
      loadAdminImages({ page: 1 });
    }
  }, [activeSection, loadAdminImages]);

  const deleteAdminImage = async (item) => {
    const id = getAdminImageId(item);

    if (!id) return;

    if (
      !window.confirm(
        "Permanently delete this generated image?\n\nThis action cannot be undone."
      )
    ) {
      return;
    }

    setImageActionId(id);

    try {
      await adminRequest(
        `/admin/images/${id}`,
        { method: "DELETE" }
      );

      if (
        getAdminImageId(selectedImage) === id
      ) {
        setSelectedImage(null);
      }

      const nextPage =
        adminImages.length === 1 &&
        imagePage > 1
          ? imagePage - 1
          : imagePage;

      await Promise.all([
        loadAdminImages({
          page: nextPage,
        }),
        loadAdminOverview({
          manualRefresh: true,
        }),
      ]);
    } catch (requestError) {
      window.alert(
        requestError?.message ||
        "Unable to delete image."
      );
    } finally {
      setImageActionId(null);
    }
  };

  const renderImages = () => (
    <section className="admin-images-page">

      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">
            AI IMAGE MANAGEMENT
          </span>

          <h1>Generated Images</h1>

          <p>
            Review AI-generated images,
            prompts, users, models and
            generation history.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          disabled={imagesLoading}
          onClick={() =>
            loadAdminImages({
              page: imagePage,
            })
          }
        >
          <RefreshCw
            size={17}
            className={
              imagesLoading
                ? "admin-spin"
                : ""
            }
          />

          {imagesLoading
            ? "Refreshing..."
            : "Refresh"}
        </button>
      </div>

      <div className="admin-image-stats">
        <div>
          <Image size={19} />
          <span>Total Images</span>
          <strong>
            {formatNumber(
              imagePagination.total ||
              stats.images
            )}
          </strong>
        </div>

        <div>
          <Activity size={19} />
          <span>Current Page</span>
          <strong>
            {formatNumber(
              adminImages.length
            )}
          </strong>
        </div>

        <div>
          <Users size={19} />
          <span>Users / Owners</span>
          <strong>
            {
              new Set(
                adminImages
                  .map(getAdminImageUser)
                  .filter(Boolean)
              ).size
            }
          </strong>
        </div>

        <div>
          <Bot size={19} />
          <span>Models on Page</span>
          <strong>
            {
              new Set(
                adminImages
                  .map(getAdminImageModel)
                  .filter(Boolean)
              ).size
            }
          </strong>
        </div>
      </div>

      <div className="admin-image-toolbar">
        <div className="admin-user-search admin-image-search">
          <Search size={17} />

          <input
            type="text"
            value={imageSearch}
            placeholder="Search prompt, user or model..."
            onChange={(event) =>
              setImageSearch(
                event.target.value
              )
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                loadAdminImages({
                  page: 1,
                });
              }
            }}
          />
        </div>

        <button
          type="button"
          className="admin-filter-button"
          onClick={() =>
            loadAdminImages({
              page: 1,
            })
          }
        >
          Search
        </button>
      </div>

      {imagesError && (
        <div className="admin-error">
          <ShieldCheck size={20} />

          <div>
            <strong>
              Images API
            </strong>

            <span>
              {imagesError}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              loadAdminImages({
                page: imagePage,
              })
            }
          >
            Retry
          </button>
        </div>
      )}

      {imagesLoading &&
      adminImages.length === 0 ? (
        <div className="admin-image-empty">
          <RefreshCw
            size={22}
            className="admin-spin"
          />
          Loading generated images...
        </div>
      ) : adminImages.length === 0 ? (
        <div className="admin-image-empty">
          <Image size={34} />

          <strong>
            No generated images found
          </strong>

          <span>
            Generated images will appear
            here when the admin Images API
            returns image history.
          </span>
        </div>
      ) : (
        <div className="admin-image-grid">
          {adminImages.map(
            (item, index) => {
              const id =
                getAdminImageId(item) ||
                String(index);

              const url =
                getAdminImageUrl(item);

              const busy =
                imageActionId === id;

              return (
                <article
                  className="admin-image-card"
                  key={id}
                >
                  <button
                    type="button"
                    className="admin-image-preview"
                    title="View image details"
                    onClick={() =>
                      setSelectedImage(item)
                    }
                  >
                    {url ? (
                      <img
                        src={url}
                        alt={
                          getAdminImagePrompt(
                            item
                          )
                        }
                        loading="lazy"
                      />
                    ) : (
                      <div className="admin-image-missing">
                        <Image size={34} />
                        <span>
                          Image unavailable
                        </span>
                      </div>
                    )}
                  </button>

                  <div className="admin-image-card-body">
                    <div className="admin-image-card-meta">
                      <span>
                        {getAdminImageModel(
                          item
                        )}
                      </span>

                      <small>
                        {item?.created_at
                          ? new Date(
                              item.created_at
                            ).toLocaleDateString()
                          : "—"}
                      </small>
                    </div>

                    <h3>
                      {getAdminImagePrompt(
                        item
                      )}
                    </h3>

                    <p>
                      {getAdminImageUser(
                        item
                      )}
                    </p>

                    <div className="admin-image-card-actions">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedImage(
                            item
                          )
                        }
                      >
                        <Image size={15} />
                        Details
                      </button>

                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open
                        </a>
                      )}

                      <button
                        type="button"
                        className="admin-delete-user"
                        disabled={busy}
                        onClick={() =>
                          deleteAdminImage(
                            item
                          )
                        }
                      >
                        {busy ? (
                          <RefreshCw
                            size={15}
                            className="admin-spin"
                          />
                        ) : (
                          <Trash2
                            size={15}
                          />
                        )}

                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            }
          )}
        </div>
      )}

      <div className="admin-pagination admin-image-pagination">
        <span>
          Page{" "}
          {imagePagination.page || 1}
          {" "}of{" "}
          {Math.max(
            imagePagination.total_pages ||
            1,
            1
          )}
          {" "}·{" "}
          {formatNumber(
            imagePagination.total
          )}
          {" "}images
        </span>

        <div>
          <button
            type="button"
            disabled={
              imagesLoading ||
              !imagePagination.has_previous
            }
            onClick={() =>
              loadAdminImages({
                page: Math.max(
                  1,
                  imagePage - 1
                ),
              })
            }
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <button
            type="button"
            disabled={
              imagesLoading ||
              !imagePagination.has_next
            }
            onClick={() =>
              loadAdminImages({
                page: imagePage + 1,
              })
            }
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {selectedImage && (
        <div
          className="admin-conversation-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              setSelectedImage(null);
            }
          }}
        >
          <div className="admin-conversation-modal admin-image-modal">

            <div className="admin-conversation-modal-head">
              <div>
                <span className="admin-eyebrow">
                  IMAGE DETAILS
                </span>

                <h2>
                  Generated Image
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedImage(null)
                }
              >
                <X size={20} />
              </button>
            </div>

            <div className="admin-image-modal-content">

              <div className="admin-image-modal-preview">
                {getAdminImageUrl(
                  selectedImage
                ) ? (
                  <img
                    src={
                      getAdminImageUrl(
                        selectedImage
                      )
                    }
                    alt={
                      getAdminImagePrompt(
                        selectedImage
                      )
                    }
                  />
                ) : (
                  <div className="admin-image-missing">
                    <Image size={42} />
                    <span>
                      Image unavailable
                    </span>
                  </div>
                )}
              </div>

              <div className="admin-image-detail-grid">
                <div>
                  <span>User</span>
                  <strong>
                    {getAdminImageUser(
                      selectedImage
                    )}
                  </strong>
                </div>

                <div>
                  <span>Model</span>
                  <strong>
                    {getAdminImageModel(
                      selectedImage
                    )}
                  </strong>
                </div>

                <div>
                  <span>Created</span>
                  <strong>
                    {selectedImage?.created_at
                      ? new Date(
                          selectedImage.created_at
                        ).toLocaleString()
                      : "—"}
                  </strong>
                </div>

                <div>
                  <span>Image ID</span>
                  <strong>
                    {getAdminImageId(
                      selectedImage
                    ) || "—"}
                  </strong>
                </div>
              </div>

              <div className="admin-conversation-prompt-box">
                <span>Prompt</span>

                <p>
                  {getAdminImagePrompt(
                    selectedImage
                  )}
                </p>
              </div>
            </div>

            <div className="admin-conversation-modal-footer">
              <button
                type="button"
                className="admin-delete-conversation-button"
                onClick={() =>
                  deleteAdminImage(
                    selectedImage
                  )
                }
              >
                <Trash2 size={16} />
                Delete Image
              </button>

              {getAdminImageUrl(
                selectedImage
              ) && (
                <a
                  className="admin-filter-button admin-image-open-link"
                  href={
                    getAdminImageUrl(
                      selectedImage
                    )
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Full Image
                </a>
              )}

              <button
                type="button"
                className="admin-filter-button"
                onClick={() =>
                  setSelectedImage(null)
                }
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </section>
  );

  // ==========================================================
  // WEB SEARCH API + MODULE
  // ==========================================================

  const loadWebSearchStats = useCallback(async () => {
    try {
      const data = await adminRequest("/admin/web-search/stats");
      setWebSearchStats({
        total_searches: data?.total_searches ?? 0,
        successful_searches: data?.successful_searches ?? 0,
        failed_searches: data?.failed_searches ?? 0,
        other_searches: data?.other_searches ?? 0,
        total_results: data?.total_results ?? 0,
        average_results: data?.average_results ?? 0,
        unique_users: data?.unique_users ?? 0,
        providers: Array.isArray(data?.providers) ? data.providers : [],
      });
    } catch (requestError) {
      console.error("Unable to load web search statistics:", requestError);
    }
  }, [adminRequest]);

  const loadWebSearches = useCallback(
    async ({ page = 1 } = {}) => {
      setWebSearchLoading(true);
      setWebSearchError("");

      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "20");

        if (webSearchQuery.trim()) {
          params.set("search", webSearchQuery.trim());
        }

        if (webSearchProvider !== "all") {
          params.set("provider", webSearchProvider);
        }

        if (webSearchStatus !== "all") {
          params.set("search_status", webSearchStatus);
        }

        const data = await adminRequest(
          `/admin/web-search?${params.toString()}`
        );

        const rows = Array.isArray(data?.searches)
          ? data.searches
          : [];
        const pagination = data?.pagination || {};

        setWebSearches(rows);
        setWebSearchPagination({
          page: pagination.page ?? page,
          limit: pagination.limit ?? 20,
          total: pagination.total ?? rows.length,
          total_pages: pagination.total_pages ?? 0,
          has_previous: Boolean(pagination.has_previous),
          has_next: Boolean(pagination.has_next),
        });
        setWebSearchPage(page);
      } catch (requestError) {
        console.error("Unable to load web searches:", requestError);
        setWebSearchError(
          requestError?.message ||
          "Unable to load web search activity."
        );
      } finally {
        setWebSearchLoading(false);
      }
    },
    [
      adminRequest,
      webSearchQuery,
      webSearchProvider,
      webSearchStatus,
    ]
  );

  useEffect(() => {
    if (activeSection === "search") {
      loadWebSearches({ page: 1 });
      loadWebSearchStats();
    }
  }, [
    activeSection,
    loadWebSearches,
    loadWebSearchStats,
  ]);

  const openWebSearch = async (item) => {
    const id = item?.id || item?._id;
    if (!id) return;

    setWebSearchDetailLoading(true);

    try {
      const data = await adminRequest(
        `/admin/web-search/${id}`
      );
      setSelectedWebSearch(data?.search || data);
    } catch (requestError) {
      window.alert(
        requestError?.message ||
        "Unable to load web search details."
      );
    } finally {
      setWebSearchDetailLoading(false);
    }
  };

  const getWebSearchUser = (item) =>
    item?.user?.name ||
    item?.user?.email ||
    item?.user_id ||
    "Unknown user";

  const getWebSearchStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (
      ["success", "successful", "completed", "ok"].includes(value)
    ) {
      return "success";
    }

    if (
      ["failed", "error", "unavailable"].includes(value)
    ) {
      return "failed";
    }

    return "other";
  };

  const getWebSearchResults = (item) => {
    const results = item?.results || item?.sources || [];
    return Array.isArray(results) ? results : [];
  };

  const renderWebSearch = () => {
    const providers = Array.from(
      new Set([
        ...(webSearchStats.providers || []),
        ...webSearches
          .map((item) => item?.provider)
          .filter(Boolean),
      ])
    );

    return (
      <section className="admin-web-search-page">
        <div className="admin-users-heading">
          <div>
            <span className="admin-eyebrow">
              WEB SEARCH MONITORING
            </span>
            <h1>Web Search</h1>
            <p>
              Monitor web-grounded AI requests, search providers,
              retrieved sources, users and search outcomes.
            </p>
          </div>

          <button
            type="button"
            className="admin-refresh-button"
            disabled={webSearchLoading}
            onClick={() => {
              loadWebSearches({ page: webSearchPage });
              loadWebSearchStats();
            }}
          >
            <RefreshCw
              size={17}
              className={webSearchLoading ? "admin-spin" : ""}
            />
            {webSearchLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="admin-web-search-stats">
          <div className="admin-web-stat primary">
            <div className="admin-web-stat-icon">
              <Search size={19} />
            </div>
            <span>Total Searches</span>
            <strong>
              {formatNumber(webSearchStats.total_searches)}
            </strong>
            <small>Web-grounded requests</small>
          </div>

          <div className="admin-web-stat success">
            <div className="admin-web-stat-icon">
              <ShieldCheck size={19} />
            </div>
            <span>Successful</span>
            <strong>
              {formatNumber(webSearchStats.successful_searches)}
            </strong>
            <small>Completed searches</small>
          </div>

          <div className="admin-web-stat failed">
            <div className="admin-web-stat-icon">
              <Activity size={19} />
            </div>
            <span>Failed</span>
            <strong>
              {formatNumber(webSearchStats.failed_searches)}
            </strong>
            <small>Failed or unavailable</small>
          </div>

          <div className="admin-web-stat">
            <div className="admin-web-stat-icon">
              <FileText size={19} />
            </div>
            <span>Results Retrieved</span>
            <strong>
              {formatNumber(webSearchStats.total_results)}
            </strong>
            <small>
              Avg. {Number(webSearchStats.average_results || 0).toFixed(1)}
              {" "}per search
            </small>
          </div>

          <div className="admin-web-stat">
            <div className="admin-web-stat-icon">
              <Users size={19} />
            </div>
            <span>Unique Users</span>
            <strong>
              {formatNumber(webSearchStats.unique_users)}
            </strong>
            <small>Users using web search</small>
          </div>
        </div>

        <div className="admin-web-search-toolbar">
          <div className="admin-user-search admin-web-search-input">
            <Search size={17} />
            <input
              type="text"
              value={webSearchQuery}
              placeholder="Search prompt, query or provider..."
              onChange={(event) =>
                setWebSearchQuery(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  loadWebSearches({ page: 1 });
                }
              }}
            />
          </div>

          <select
            value={webSearchProvider}
            onChange={(event) =>
              setWebSearchProvider(event.target.value)
            }
          >
            <option value="all">All providers</option>
            {providers.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>

          <select
            value={webSearchStatus}
            onChange={(event) =>
              setWebSearchStatus(event.target.value)
            }
          >
            <option value="all">All statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="error">Error</option>
            <option value="unavailable">Unavailable</option>
          </select>

          <button
            type="button"
            className="admin-filter-button"
            onClick={() => loadWebSearches({ page: 1 })}
          >
            Apply Filters
          </button>

          <button
            type="button"
            className="admin-web-clear-button"
            onClick={() => {
              setWebSearchQuery("");
              setWebSearchProvider("all");
              setWebSearchStatus("all");
            }}
          >
            Clear
          </button>
        </div>

        <div className="admin-web-search-summary">
          <div>
            <Search size={16} />
            <span>
              {formatNumber(webSearchPagination.total)} search records
            </span>
          </div>
          <span>
            Page {webSearchPagination.page || 1} of{" "}
            {Math.max(webSearchPagination.total_pages || 1, 1)}
          </span>
        </div>

        {webSearchError && (
          <div className="admin-error">
            <ShieldCheck size={20} />
            <div>
              <strong>Web Search API</strong>
              <span>{webSearchError}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                loadWebSearches({ page: webSearchPage })
              }
            >
              Retry
            </button>
          </div>
        )}

        <div className="admin-web-search-card">
          <div className="admin-users-table-scroll">
            <table className="admin-users-table admin-web-search-table">
              <thead>
                <tr>
                  <th>User / Prompt</th>
                  <th>Search Query</th>
                  <th>Provider</th>
                  <th>Status</th>
                  <th>Results</th>
                  <th>Created</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {webSearchLoading ? (
                  <tr>
                    <td colSpan="7" className="admin-table-message">
                      <RefreshCw
                        size={20}
                        className="admin-spin"
                      />
                      Loading web search activity...
                    </td>
                  </tr>
                ) : webSearches.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="admin-table-message">
                      <div className="admin-web-empty">
                        <Search size={25} />
                        <strong>No web searches found</strong>
                        <span>
                          Web-grounded requests will appear here when users
                          enable Web Search.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  webSearches.map((item, index) => {
                    const id = item?.id || item?._id || index;
                    const statusClass =
                      getWebSearchStatusClass(item?.status);

                    return (
                      <tr key={id}>
                        <td>
                          <div className="admin-web-user-prompt">
                            <strong>{getWebSearchUser(item)}</strong>
                            <span title={item?.prompt || ""}>
                              {item?.prompt || "No prompt stored"}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div
                            className="admin-web-query"
                            title={item?.query || ""}
                          >
                            {item?.query || "—"}
                          </div>
                        </td>

                        <td>
                          <span className="admin-web-provider">
                            {item?.provider || "—"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`admin-web-status ${statusClass}`}
                          >
                            <span />
                            {item?.status || "Unknown"}
                          </span>
                        </td>

                        <td>
                          <strong>
                            {formatNumber(item?.result_count || 0)}
                          </strong>
                        </td>

                        <td>
                          {item?.created_at
                            ? new Date(item.created_at).toLocaleString()
                            : "—"}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="admin-web-view-button"
                            disabled={webSearchDetailLoading}
                            onClick={() => openWebSearch(item)}
                          >
                            <Search size={15} />
                            View
                          </button>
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
              Showing {formatNumber(webSearches.length)} of{" "}
              {formatNumber(webSearchPagination.total)} records
            </span>

            <div>
              <button
                type="button"
                disabled={
                  webSearchLoading ||
                  !webSearchPagination.has_previous
                }
                onClick={() =>
                  loadWebSearches({
                    page: Math.max(1, webSearchPage - 1),
                  })
                }
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                disabled={
                  webSearchLoading ||
                  !webSearchPagination.has_next
                }
                onClick={() =>
                  loadWebSearches({
                    page: webSearchPage + 1,
                  })
                }
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {selectedWebSearch && (
          <div
            className="admin-conversation-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedWebSearch(null);
              }
            }}
          >
            <div className="admin-conversation-modal admin-web-search-modal">
              <div className="admin-conversation-modal-head">
                <div>
                  <span className="admin-eyebrow">
                    WEB SEARCH DETAILS
                  </span>
                  <h2>Search Activity</h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedWebSearch(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-web-detail-body">
                <div className="admin-web-detail-grid">
                  <div>
                    <span>User</span>
                    <strong>
                      {getWebSearchUser(selectedWebSearch)}
                    </strong>
                  </div>
                  <div>
                    <span>Provider</span>
                    <strong>
                      {selectedWebSearch?.provider || "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>
                      {selectedWebSearch?.status || "Unknown"}
                    </strong>
                  </div>
                  <div>
                    <span>Results</span>
                    <strong>
                      {formatNumber(
                        selectedWebSearch?.result_count || 0
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Interaction</span>
                    <strong>
                      {selectedWebSearch?.interaction_type || "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Created</span>
                    <strong>
                      {selectedWebSearch?.created_at
                        ? new Date(
                            selectedWebSearch.created_at
                          ).toLocaleString()
                        : "—"}
                    </strong>
                  </div>
                </div>

                <div className="admin-web-detail-section">
                  <span>Original Prompt</span>
                  <p>
                    {selectedWebSearch?.prompt ||
                      "No prompt stored."}
                  </p>
                </div>

                <div className="admin-web-detail-section">
                  <span>Search Query</span>
                  <p>
                    {selectedWebSearch?.query ||
                      "No search query stored."}
                  </p>
                </div>

                {selectedWebSearch?.error && (
                  <div className="admin-web-detail-section error">
                    <span>Error</span>
                    <p>{selectedWebSearch.error}</p>
                  </div>
                )}

                <div className="admin-web-results-head">
                  <div>
                    <span className="admin-eyebrow">
                      RETRIEVED SOURCES
                    </span>
                    <h3>
                      {formatNumber(
                        getWebSearchResults(selectedWebSearch).length
                      )}{" "}
                      sources
                    </h3>
                  </div>
                </div>

                <div className="admin-web-source-list">
                  {getWebSearchResults(selectedWebSearch).length === 0 ? (
                    <div className="admin-web-source-empty">
                      <FileText size={20} />
                      No source details were stored for this search.
                    </div>
                  ) : (
                    getWebSearchResults(selectedWebSearch).map(
                      (source, index) => {
                        const title =
                          source?.title ||
                          source?.name ||
                          source?.url ||
                          `Source ${index + 1}`;
                        const url =
                          source?.url ||
                          source?.link ||
                          source?.href ||
                          "";
                        const snippet =
                          source?.snippet ||
                          source?.description ||
                          source?.content ||
                          "";

                        return (
                          <article
                            className="admin-web-source-card"
                            key={`${url}-${index}`}
                          >
                            <div className="admin-web-source-number">
                              {index + 1}
                            </div>
                            <div>
                              <strong>{title}</strong>
                              {snippet && <p>{snippet}</p>}
                              {url && (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {url}
                                </a>
                              )}
                            </div>
                          </article>
                        );
                      }
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  };

  // ==========================================================
  // ANALYTICS API + MODULE
  // ==========================================================
  const loadAnalytics = useCallback(
    async (days = analyticsDays) => {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const query = `?days=${encodeURIComponent(days)}`;

        const [overviewData, activityData, modelData, userData] =
          await Promise.all([
            adminRequest(`/admin/analytics/overview${query}`),
            adminRequest(`/admin/analytics/activity${query}`),
            adminRequest(`/admin/analytics/models${query}`),
            adminRequest(`/admin/analytics/users${query}`),
          ]);

        setAnalyticsOverview(overviewData || null);
        setAnalyticsActivity(
          Array.isArray(activityData?.activity)
            ? activityData.activity
            : []
        );
        setAnalyticsModels(
          Array.isArray(modelData?.models)
            ? modelData.models
            : []
        );
        setAnalyticsUsers(userData || null);
      } catch (requestError) {
        console.error("Unable to load analytics:", requestError);
        setAnalyticsError(
          requestError?.message || "Unable to load analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [adminRequest, analyticsDays]
  );

  useEffect(() => {
    if (activeSection === "analytics") {
      loadAnalytics(analyticsDays);
    }
  }, [activeSection, analyticsDays, loadAnalytics]);

  const analyticsMaxActivity = useMemo(() => {
    const values = analyticsActivity.flatMap((item) => [
      Number(item?.interactions) || 0,
      Number(item?.generated_images) || 0,
      Number(item?.web_searches) || 0,
      Number(item?.new_users) || 0,
    ]);

    return Math.max(1, ...values);
  }, [analyticsActivity]);

  const analyticsMaxModelRequests = useMemo(
    () =>
      Math.max(
        1,
        ...analyticsModels.map(
          (model) => Number(model?.requests) || 0
        )
      ),
    [analyticsModels]
  );

  const analyticsMetricOptions = {
    interactions: { label: "Interactions", key: "interactions" },
    generated_images: { label: "Generated Images", key: "generated_images" },
    web_searches: { label: "Web Searches", key: "web_searches" },
    new_users: { label: "New Users", key: "new_users" },
  };

  const analyticsSelectedMetric =
    analyticsMetricOptions[analyticsMetric] ||
    analyticsMetricOptions.interactions;

  const analyticsTimelineMax = Math.max(
    1,
    ...analyticsActivity.map(
      (item) => Number(item?.[analyticsSelectedMetric.key]) || 0
    )
  );

  const analyticsPieData = useMemo(() => {
    if (analyticsPieMetric === "responses") {
      return [
        {
          label: "Successful",
          value: Number(analyticsOverview?.responses?.successful) || 0,
        },
        {
          label: "Failed",
          value: Number(analyticsOverview?.responses?.failed) || 0,
        },
      ].filter((item) => item.value > 0);
    }

    if (analyticsPieMetric === "users") {
      const totals = analyticsUsers?.totals || {};
      return [
        { label: "Active", value: Number(totals.active) || 0 },
        { label: "Disabled", value: Number(totals.disabled) || 0 },
      ].filter((item) => item.value > 0);
    }

    const activity = analyticsOverview?.activity || {};
    return [
      {
        label: "Comparisons",
        value: Number(activity.comparisons) || 0,
      },
      { label: "Chats", value: Number(activity.chats) || 0 },
      {
        label: "Web Searches",
        value: Number(activity.web_searches) || 0,
      },
      {
        label: "Generated Images",
        value: Number(activity.generated_images) || 0,
      },
    ].filter((item) => item.value > 0);
  }, [analyticsOverview, analyticsUsers, analyticsPieMetric]);

  const analyticsPieTotal = analyticsPieData.reduce(
    (total, item) => total + item.value,
    0
  );

  let analyticsPieOffset = 0;
  const analyticsPieGradient = analyticsPieData.length
    ? `conic-gradient(${analyticsPieData
        .map((item, index) => {
          const start = analyticsPieOffset;
          const size = analyticsPieTotal
            ? (item.value / analyticsPieTotal) * 100
            : 0;
          analyticsPieOffset += size;
          return `var(--analytics-pie-${(index % 6) + 1}) ${start}% ${analyticsPieOffset}%`;
        })
        .join(", ")})`
    : "conic-gradient(#e5e7eb 0 100%)";

  const renderAnalytics = () => {
    const overview = analyticsOverview || {};
    const usersData = analyticsUsers || {};
    const userTotals = usersData?.totals || {};
    const providers = Array.isArray(
      usersData?.authentication_providers
    )
      ? usersData.authentication_providers
      : [];
    const roles = Array.isArray(usersData?.roles)
      ? usersData.roles
      : [];
    const mostUsedModel = overview?.most_used_model;
    const period = overview?.period || {};

    return (
      <section className="admin-analytics-page">
        <div className="admin-users-heading">
          <div>
            <span className="admin-eyebrow">
              SYSTEM ANALYTICS
            </span>
            <h1>Analytics</h1>
            <p>
              Monitor usage, response performance, model activity
              and user growth across the platform.
            </p>
          </div>

          <div className="admin-analytics-actions">
            <select
              value={analyticsDays}
              onChange={(event) =>
                setAnalyticsDays(Number(event.target.value))
              }
              disabled={analyticsLoading}
              aria-label="Analytics period"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 365 days</option>
            </select>

            <button
              type="button"
              className="admin-refresh-button"
              disabled={analyticsLoading}
              onClick={() => loadAnalytics(analyticsDays)}
            >
              <RefreshCw
                size={17}
                className={analyticsLoading ? "admin-spin" : ""}
              />
              {analyticsLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {analyticsError && (
          <div className="admin-error">
            <ShieldCheck size={20} />
            <div>
              <strong>Analytics API</strong>
              <span>{analyticsError}</span>
            </div>
            <button
              type="button"
              onClick={() => loadAnalytics(analyticsDays)}
            >
              Retry
            </button>
          </div>
        )}

        <div className="admin-analytics-period">
          <Activity size={14} />
          <span>
            {period?.from && period?.to
              ? `${new Date(period.from).toLocaleDateString()} – ${new Date(
                  period.to
                ).toLocaleDateString()}`
              : `Last ${analyticsDays} days`}
          </span>
        </div>

        <div className="admin-analytics-control-panel">
          <div className="admin-analytics-control-heading">
            <div>
              <strong>Visual Controls</strong>
              <span>Manually choose the chart, metric and amount of data shown.</span>
            </div>
            <Settings size={19} />
          </div>

          <div className="admin-analytics-controls">
            <label>
              <span>Visualization</span>
              <select
                value={analyticsChartMode}
                onChange={(event) =>
                  setAnalyticsChartMode(event.target.value)
                }
              >
                <option value="timeline">Timeline</option>
                <option value="bars">Bar Chart</option>
                <option value="pie">Pie / Donut</option>
              </select>
            </label>

            <label>
              <span>Timeline metric</span>
              <select
                value={analyticsMetric}
                onChange={(event) =>
                  setAnalyticsMetric(event.target.value)
                }
              >
                <option value="interactions">Interactions</option>
                <option value="generated_images">Generated Images</option>
                <option value="web_searches">Web Searches</option>
                <option value="new_users">New Users</option>
              </select>
            </label>

            <label>
              <span>Pie data</span>
              <select
                value={analyticsPieMetric}
                onChange={(event) =>
                  setAnalyticsPieMetric(event.target.value)
                }
              >
                <option value="activity">Activity Mix</option>
                <option value="responses">Response Status</option>
                <option value="users">Account Status</option>
              </select>
            </label>

            <label>
              <span>Top models</span>
              <select
                value={analyticsTopModels}
                onChange={(event) =>
                  setAnalyticsTopModels(Number(event.target.value))
                }
              >
                <option value={3}>Top 3</option>
                <option value={5}>Top 5</option>
                <option value={10}>Top 10</option>
                <option value={25}>Top 25</option>
              </select>
            </label>

            <label className="admin-analytics-check">
              <input
                type="checkbox"
                checked={analyticsShowValues}
                onChange={(event) =>
                  setAnalyticsShowValues(event.target.checked)
                }
              />
              <span>Show chart values</span>
            </label>
          </div>
        </div>

        <div className="admin-analytics-stat-grid">
          <article className="admin-analytics-stat-card">
            <Users size={20} />
            <span>Total Users</span>
            <strong>
              {analyticsLoading && !analyticsOverview
                ? "—"
                : formatNumber(
                    overview?.users?.total ?? userTotals?.users ?? 0
                  )}
            </strong>
            <small>
              {formatNumber(overview?.users?.new ?? 0)} new in period
            </small>
          </article>

          <article className="admin-analytics-stat-card">
            <MessageSquare size={20} />
            <span>Interactions</span>
            <strong>
              {formatNumber(overview?.activity?.interactions ?? 0)}
            </strong>
            <small>
              {formatNumber(overview?.activity?.comparisons ?? 0)} comparisons
            </small>
          </article>

          <article className="admin-analytics-stat-card">
            <ShieldCheck size={20} />
            <span>Success Rate</span>
            <strong>
              {Number(overview?.responses?.success_rate || 0).toFixed(1)}%
            </strong>
            <small>
              {formatNumber(overview?.responses?.successful ?? 0)} successful
            </small>
          </article>

          <article className="admin-analytics-stat-card">
            <Gauge size={20} />
            <span>Avg. Response</span>
            <strong>
              {Number(
                overview?.responses?.average_response_time || 0
              ).toFixed(2)}s
            </strong>
            <small>
              {formatNumber(overview?.responses?.total ?? 0)} model responses
            </small>
          </article>

          <article className="admin-analytics-stat-card">
            <Search size={20} />
            <span>Web Searches</span>
            <strong>
              {formatNumber(overview?.activity?.web_searches ?? 0)}
            </strong>
            <small>Web-grounded interactions</small>
          </article>

          <article className="admin-analytics-stat-card">
            <Image size={20} />
            <span>Generated Images</span>
            <strong>
              {formatNumber(overview?.activity?.generated_images ?? 0)}
            </strong>
            <small>Images generated in period</small>
          </article>
        </div>

        <div className="admin-analytics-grid">
          <article className="admin-panel admin-analytics-wide">
            <div className="admin-panel-header">
              <div>
                <h2>
                  {analyticsChartMode === "pie"
                    ? "Distribution"
                    : analyticsChartMode === "bars"
                      ? "Activity Bar Chart"
                      : "Activity Timeline"}
                </h2>
                <p>
                  {analyticsChartMode === "pie"
                    ? "Part-to-whole analytics for the selected category"
                    : `${analyticsSelectedMetric.label} across the selected period`}
                </p>
              </div>
              {analyticsChartMode === "pie" ? (
                <Gauge size={20} />
              ) : (
                <BarChart3 size={20} />
              )}
            </div>

            {analyticsLoading && analyticsActivity.length === 0 ? (
              <div className="admin-analytics-empty">
                <RefreshCw size={20} className="admin-spin" />
                Loading analytics...
              </div>
            ) : analyticsChartMode === "pie" ? (
              analyticsPieData.length === 0 ? (
                <div className="admin-analytics-empty">
                  No distribution data for this period.
                </div>
              ) : (
                <div className="admin-analytics-pie-layout">
                  <div
                    className="admin-analytics-donut"
                    style={{ background: analyticsPieGradient }}
                  >
                    <div>
                      <strong>{formatNumber(analyticsPieTotal)}</strong>
                      <span>Total</span>
                    </div>
                  </div>

                  <div className="admin-analytics-pie-legend">
                    {analyticsPieData.map((item, index) => (
                      <div key={item.label}>
                        <i
                          className={`analytics-pie-color-${(index % 6) + 1}`}
                        />
                        <span>{item.label}</span>
                        <strong>
                          {formatNumber(item.value)}
                          {analyticsShowValues && analyticsPieTotal > 0
                            ? ` · ${(
                                (item.value / analyticsPieTotal) *
                                100
                              ).toFixed(1)}%`
                            : ""}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : analyticsActivity.length === 0 ? (
              <div className="admin-analytics-empty">
                No activity data for this period.
              </div>
            ) : analyticsChartMode === "bars" ? (
              <div className="admin-analytics-manual-bars">
                {analyticsActivity.map((item) => {
                  const value =
                    Number(
                      item?.[analyticsSelectedMetric.key]
                    ) || 0;
                  const width =
                    (value / analyticsTimelineMax) * 100;

                  return (
                    <div
                      className="admin-analytics-manual-bar-row"
                      key={item.date}
                    >
                      <span>
                        {new Date(
                          `${item.date}T00:00:00`
                        ).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <div>
                        <i style={{ width: `${width}%` }} />
                      </div>
                      {analyticsShowValues && (
                        <strong>{formatNumber(value)}</strong>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="admin-analytics-timeline">
                <div className="admin-analytics-timeline-track">
                  {analyticsActivity.map((item) => {
                    const value =
                      Number(
                        item?.[analyticsSelectedMetric.key]
                      ) || 0;
                    const height = Math.max(
                      3,
                      (value / analyticsTimelineMax) * 100
                    );

                    return (
                      <div
                        className="admin-analytics-timeline-point"
                        key={item.date}
                        title={`${item.date}: ${value} ${analyticsSelectedMetric.label}`}
                      >
                        {analyticsShowValues && (
                          <b>{formatNumber(value)}</b>
                        )}
                        <div>
                          <i style={{ height: `${height}%` }} />
                        </div>
                        <small>
                          {new Date(
                            `${item.date}T00:00:00`
                          ).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </small>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </article>

          <article className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2>Top Model</h2>
                <p>Most-used AI model in this period</p>
              </div>
              <Bot size={20} />
            </div>

            <div className="admin-analytics-feature">
              <div className="admin-model-icon">
                <Bot size={24} />
              </div>
              <strong>
                {mostUsedModel?.model || "No model activity"}
              </strong>
              <span>
                {mostUsedModel?.model_id || "—"}
              </span>
              <div>
                <b>{formatNumber(mostUsedModel?.requests ?? 0)}</b>
                <small>requests</small>
              </div>
            </div>
          </article>
        </div>

        <div className="admin-analytics-grid">
          <article className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2>Model Usage</h2>
                <p>Requests and provider performance</p>
              </div>
              <Bot size={20} />
            </div>

            <div className="admin-analytics-model-list">
              {analyticsModels.length === 0 ? (
                <div className="admin-analytics-empty">
                  No model usage data.
                </div>
              ) : (
                analyticsModels.slice(0, analyticsTopModels).map((model, index) => {
                  const successRate = model.requests
                    ? (Number(model.successful || 0) /
                        Number(model.requests)) *
                      100
                    : 0;

                  return (
                    <div
                      className="admin-analytics-model-row"
                      key={`${model.model_id || model.model}-${index}`}
                    >
                      <div className="admin-analytics-model-title">
                        <div>
                          <strong>{model.model || "Unknown model"}</strong>
                          <span>{model.model_id || "—"}</span>
                        </div>
                        <b>{formatNumber(model.requests)}</b>
                      </div>

                      <div className="admin-analytics-progress">
                        <span
                          style={{
                            width: `${
                              (Number(model.requests || 0) /
                                analyticsMaxModelRequests) *
                              100
                            }%`,
                          }}
                        />
                      </div>

                      <div className="admin-analytics-model-meta">
                        <span>{successRate.toFixed(1)}% success</span>
                        <span>
                          {Number(
                            model.average_response_time || 0
                          ).toFixed(2)}s avg.
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          <article className="admin-panel">
            <div className="admin-panel-header">
              <div>
                <h2>User Accounts</h2>
                <p>Account status and verification</p>
              </div>
              <Users size={20} />
            </div>

            <div className="admin-analytics-user-grid">
              <div>
                <strong>{formatNumber(userTotals.users ?? 0)}</strong>
                <span>Total</span>
              </div>
              <div>
                <strong>{formatNumber(userTotals.active ?? 0)}</strong>
                <span>Active</span>
              </div>
              <div>
                <strong>{formatNumber(userTotals.disabled ?? 0)}</strong>
                <span>Disabled</span>
              </div>
              <div>
                <strong>{formatNumber(userTotals.verified ?? 0)}</strong>
                <span>Verified</span>
              </div>
            </div>

            <div className="admin-analytics-breakdown">
              <h3>Authentication Providers</h3>
              {providers.length === 0 ? (
                <span className="admin-muted">No provider data.</span>
              ) : (
                providers.map((item) => (
                  <div key={item.provider}>
                    <span>{item.provider || "local"}</span>
                    <strong>{formatNumber(item.count)}</strong>
                  </div>
                ))
              )}
            </div>

            <div className="admin-analytics-breakdown">
              <h3>Roles</h3>
              {roles.length === 0 ? (
                <span className="admin-muted">No role data.</span>
              ) : (
                roles.map((item) => (
                  <div key={item.role}>
                    <span>{item.role || "user"}</span>
                    <strong>{formatNumber(item.count)}</strong>
                  </div>
                ))
              )}
            </div>
          </article>
        </div>
      </section>
    );
  };


  // ==========================================================
  // SYSTEM HEALTH MODULE
  // ==========================================================
  const renderSystemHealth = () => {
    const health = systemHealth || {};
    const healthServices = health?.services || {};
    const counts = health?.counts || {};
    const runtime = health?.runtime || {};
    const overall = String(health?.overall_status || "checking").toLowerCase();

    const serviceRows = [
      ["Backend API", healthServices.backend_api, Server],
      ["MongoDB", healthServices.database, Database],
      ["Authentication", healthServices.authentication, ShieldCheck],
      ["Gemini", healthServices.gemini, Bot],
      ["OpenRouter", healthServices.openrouter, Bot],
      ["Web Search", healthServices.web_search, Search],
      ["Image Generation", healthServices.image_generation, Image],
      ["Document Analysis", healthServices.document_analysis, FileText],
    ];

    const statusLabel =
      overall === "operational"
        ? "Operational"
        : overall === "degraded"
          ? "Degraded"
          : overall === "down"
            ? "Down"
            : "Checking";

    const maxLatency = Math.max(
      1,
      ...systemHealthHistory.map((item) =>
        Number(item?.response_time_ms) || 0
      )
    );

    return (
      <section className="admin-system-health-page">
        <div className="admin-users-heading">
          <div>
            <span className="admin-eyebrow">SYSTEM MONITORING</span>
            <h1>System Health</h1>
            <p>
              Monitor backend services, database latency, integrations and
              recent health-check performance.
            </p>
          </div>

          <div className="admin-health-actions">
            <select
              value={healthHistoryLimit}
              onChange={(event) =>
                setHealthHistoryLimit(Number(event.target.value))
              }
              disabled={systemHealthLoading}
              aria-label="Health history limit"
            >
              <option value={20}>Last 20 checks</option>
              <option value={50}>Last 50 checks</option>
              <option value={100}>Last 100 checks</option>
              <option value={200}>Last 200 checks</option>
            </select>

            <button
              type="button"
              className="admin-refresh-button"
              disabled={systemHealthLoading}
              onClick={() => loadSystemHealth({ manualRefresh: true })}
            >
              <RefreshCw
                size={17}
                className={systemHealthLoading ? "admin-spin" : ""}
              />
              {systemHealthLoading ? "Checking..." : "Refresh Health"}
            </button>
          </div>
        </div>

        {systemHealthError && (
          <div className="admin-error">
            <ShieldCheck size={20} />
            <div>
              <strong>System Health API</strong>
              <span>{systemHealthError}</span>
            </div>
            <button
              type="button"
              onClick={() => loadSystemHealth({ manualRefresh: true })}
            >
              Retry
            </button>
          </div>
        )}

        <div className={`admin-health-hero ${overall}`}>
          <div className="admin-health-hero-icon">
            <Activity size={30} />
          </div>
          <div>
            <span>Overall system status</span>
            <h2>{systemHealthLoading && !systemHealth ? "Checking..." : statusLabel}</h2>
            <p>
              {health?.checked_at
                ? `Last checked ${new Date(health.checked_at).toLocaleString()}`
                : "Waiting for the first system health check."}
            </p>
          </div>
          <div className="admin-health-hero-time">
            <span>Health check response</span>
            <strong>
              {health?.response_time_ms != null
                ? `${Number(health.response_time_ms).toFixed(2)} ms`
                : "—"}
            </strong>
          </div>
        </div>

        <div className="admin-health-summary-grid">
          <article>
            <Database size={19} />
            <span>MongoDB latency</span>
            <strong>
              {healthServices?.database?.latency_ms != null
                ? `${Number(healthServices.database.latency_ms).toFixed(2)} ms`
                : "—"}
            </strong>
          </article>
          <article>
            <Users size={19} />
            <span>Users</span>
            <strong>{counts?.users != null ? formatNumber(counts.users) : "—"}</strong>
          </article>
          <article>
            <MessageSquare size={19} />
            <span>Conversations</span>
            <strong>
              {counts?.conversations != null
                ? formatNumber(counts.conversations)
                : "—"}
            </strong>
          </article>
          <article>
            <Image size={19} />
            <span>Generated images</span>
            <strong>
              {counts?.generated_images != null
                ? formatNumber(counts.generated_images)
                : "—"}
            </strong>
          </article>
          <article>
            <Search size={19} />
            <span>Web searches</span>
            <strong>
              {counts?.web_searches != null
                ? formatNumber(counts.web_searches)
                : "—"}
            </strong>
          </article>
        </div>

        <div className="admin-health-layout">
          <div className="admin-panel admin-health-services-panel">
            <div className="admin-panel-header">
              <div>
                <h2>Service Status</h2>
                <p>Current backend and integration availability</p>
              </div>
              <Server size={20} />
            </div>

            <div className="admin-health-service-grid">
              {serviceRows.map(([label, service, Icon]) => {
                const rawStatus = String(service?.status || "checking").toLowerCase();
                const visualStatus =
                  rawStatus === "operational" || rawStatus === "online" || rawStatus === "healthy"
                    ? "online"
                    : rawStatus === "down" || rawStatus === "offline" || rawStatus === "unavailable"
                      ? "offline"
                      : rawStatus === "degraded"
                        ? "degraded"
                        : "checking";

                return (
                  <article className="admin-health-service-card" key={label}>
                    <div className="admin-health-service-top">
                      <div className="admin-health-service-icon">
                        <Icon size={18} />
                      </div>
                      <span className={`admin-health-pill ${visualStatus}`}>
                        <i />
                        {rawStatus === "operational"
                          ? "Operational"
                          : rawStatus === "degraded"
                            ? "Degraded"
                            : rawStatus === "down"
                              ? "Down"
                              : rawStatus === "unavailable"
                                ? "Unavailable"
                                : rawStatus === "checking"
                                  ? "Checking"
                                  : rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)}
                      </span>
                    </div>
                    <h3>{service?.name || label}</h3>
                    <p>{service?.detail || "No service detail available."}</p>
                    {service?.latency_ms != null && (
                      <small>
                        Latency: {Number(service.latency_ms).toFixed(2)} ms
                      </small>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          <div className="admin-panel admin-health-runtime-panel">
            <div className="admin-panel-header">
              <div>
                <h2>Runtime</h2>
                <p>Backend environment information</p>
              </div>
              <Gauge size={20} />
            </div>

            <div className="admin-health-runtime-list">
              <div><span>Python</span><strong>{runtime?.python || "—"}</strong></div>
              <div><span>Platform</span><strong>{runtime?.platform || "—"}</strong></div>
              <div><span>Release</span><strong>{runtime?.platform_release || "—"}</strong></div>
              <div>
                <span>History samples</span>
                <strong>{formatNumber(systemHealthHistory.length)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-panel admin-health-history-panel">
          <div className="admin-panel-header">
            <div>
              <h2>Health Check Timeline</h2>
              <p>Recent backend health-check response times</p>
            </div>
            <Activity size={20} />
          </div>

          {systemHealthHistory.length === 0 ? (
            <div className="admin-health-empty">
              {systemHealthLoading
                ? "Loading health history..."
                : "No health history is available yet. Refresh to create a snapshot."}
            </div>
          ) : (
            <>
              <div className="admin-health-chart">
                {systemHealthHistory.map((item, index) => {
                  const latency = Number(item?.response_time_ms) || 0;
                  const itemStatus = String(item?.overall_status || "checking").toLowerCase();
                  const height = Math.max(6, (latency / maxLatency) * 100);

                  return (
                    <div
                      className="admin-health-chart-column"
                      key={item?.id || `${item?.checked_at || "health"}-${index}`}
                      title={`${item?.checked_at ? new Date(item.checked_at).toLocaleString() : "Health check"} · ${latency.toFixed(2)} ms · ${itemStatus}`}
                    >
                      <span
                        className={`admin-health-chart-bar ${itemStatus}`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="admin-health-chart-footer">
                <span>
                  {systemHealthHistory[0]?.checked_at
                    ? new Date(systemHealthHistory[0].checked_at).toLocaleString()
                    : "Older"}
                </span>
                <strong>Response time (ms)</strong>
                <span>
                  {systemHealthHistory.at(-1)?.checked_at
                    ? new Date(systemHealthHistory.at(-1).checked_at).toLocaleString()
                    : "Latest"}
                </span>
              </div>
            </>
          )}
        </div>
      </section>
    );
  };

  // ==========================================================
  // MODULE PLACEHOLDER
  // ==========================================================

  // ==========================================================
  // REPORTS MODULE
  // ==========================================================
  const renderReports = () => {
    const summary = reportsSummary?.data || {};
    const usersData = summary?.users || {};
    const activityData = summary?.activity || {};
    const responsesData = summary?.responses || {};
    const healthData = summary?.system_health || {};

    const reportTypes = [
      ["summary", "Summary"],
      ["users", "Users"],
      ["activity", "Activity"],
      ["models", "AI Models"],
      ["conversations", "Conversations"],
      ["web_search", "Web Search"],
      ["images", "Images"],
      ["system_health", "System Health"],
    ];

    const preview = selectedReport
      ? reportData(selectedReport)
      : null;

    return (
      <section className="admin-reports-page">
        <div className="admin-users-heading">
          <div>
            <span className="admin-eyebrow">ADMIN REPORTING</span>
            <h1>Reports</h1>
            <p>
              Generate, review and export administrative reports across
              users, AI activity, searches, images and system health.
            </p>
          </div>

          <button
            type="button"
            className="admin-refresh-button"
            disabled={reportsLoading}
            onClick={() => loadReports({ page: reportsPage })}
          >
            <RefreshCw
              size={17}
              className={reportsLoading ? "admin-spin" : ""}
            />
            {reportsLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="admin-report-controls">
          <div>
            <label>Report type</label>
            <select
              value={reportsType}
              onChange={(event) => setReportsType(event.target.value)}
            >
              {reportTypes.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Period</label>
            <select
              value={reportsDays}
              onChange={(event) =>
                setReportsDays(Number(event.target.value))
              }
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 365 days</option>
            </select>
          </div>

          <button
            type="button"
            className="admin-report-generate"
            disabled={reportsGenerating}
            onClick={generateAdminReport}
          >
            {reportsGenerating ? (
              <RefreshCw size={17} className="admin-spin" />
            ) : (
              <FileText size={17} />
            )}
            {reportsGenerating ? "Generating..." : "Generate Report"}
          </button>
        </div>

        {reportsError && (
          <div className="admin-error">
            <ShieldCheck size={20} />
            <div>
              <strong>Reports API</strong>
              <span>{reportsError}</span>
            </div>
            <button
              type="button"
              onClick={() => loadReports({ page: reportsPage })}
            >
              Retry
            </button>
          </div>
        )}

        <div className="admin-report-summary-grid">
          <article>
            <Users size={19} />
            <span>Total Users</span>
            <strong>{formatNumber(usersData.total)}</strong>
            <small>{formatNumber(usersData.new_in_period)} new in period</small>
          </article>
          <article>
            <MessageSquare size={19} />
            <span>Interactions</span>
            <strong>{formatNumber(activityData.interactions)}</strong>
            <small>{formatNumber(activityData.comparisons)} comparisons</small>
          </article>
          <article>
            <ShieldCheck size={19} />
            <span>Success Rate</span>
            <strong>{Number(responsesData.success_rate || 0).toFixed(1)}%</strong>
            <small>{formatNumber(responsesData.successful)} successful responses</small>
          </article>
          <article>
            <Activity size={19} />
            <span>Health Checks</span>
            <strong>{formatNumber(healthData.checks)}</strong>
            <small>{formatNumber(healthData.operational)} operational</small>
          </article>
        </div>

        <div className="admin-report-layout">
          <div className="admin-report-panel">
            <div className="admin-report-panel-head">
              <div>
                <h2>Generated Reports</h2>
                <p>{formatNumber(reportsPagination.total)} saved reports</p>
              </div>
              <FileText size={20} />
            </div>

            <div className="admin-report-table-scroll">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>Report</th>
                    <th>Type</th>
                    <th>Period</th>
                    <th>Generated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reportsLoading && savedReports.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="admin-table-message">
                        <RefreshCw size={18} className="admin-spin" /> Loading reports...
                      </td>
                    </tr>
                  ) : savedReports.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="admin-table-message">
                        No generated reports yet.
                      </td>
                    </tr>
                  ) : (
                    savedReports.map((report) => {
                      const busy = reportActionId === report.id;
                      return (
                        <tr key={report.id}>
                          <td>
                            <strong>{report.title || "Admin Report"}</strong>
                          </td>
                          <td>
                            <span className="admin-report-type">
                              {String(report.report_type || "summary")
                                .replace(/_/g, " ")}
                            </span>
                          </td>
                          <td>{report.days || 30} days</td>
                          <td>
                            {report.created_at
                              ? new Date(report.created_at).toLocaleString()
                              : "—"}
                          </td>
                          <td>
                            <div className="admin-user-actions">
                              <button
                                type="button"
                                disabled={busy}
                                title="Preview report"
                                onClick={() => openAdminReport(report)}
                              >
                                {busy ? (
                                  <RefreshCw size={16} className="admin-spin" />
                                ) : (
                                  <FileText size={16} />
                                )}
                              </button>
                              <button
                                type="button"
                                title="Export CSV"
                                onClick={() => downloadReportCSV(report)}
                              >
                                <BarChart3 size={16} />
                              </button>
                              <button
                                type="button"
                                title="Print / Save PDF"
                                onClick={() => printReportPDF(report)}
                              >
                                <Upload size={16} />
                              </button>
                              <button
                                type="button"
                                className="admin-delete-user"
                                disabled={busy}
                                title="Delete report"
                                onClick={() => deleteAdminReport(report)}
                              >
                                <Trash2 size={16} />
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
                Page {reportsPagination.page || 1} of{" "}
                {Math.max(reportsPagination.total_pages || 0, 1)}
              </span>
              <div>
                <button
                  type="button"
                  disabled={reportsLoading || !reportsPagination.has_previous}
                  onClick={() =>
                    loadReports({ page: Math.max(1, reportsPage - 1) })
                  }
                >
                  <ChevronLeft size={16} /> Previous
                </button>
                <button
                  type="button"
                  disabled={reportsLoading || !reportsPagination.has_next}
                  onClick={() => loadReports({ page: reportsPage + 1 })}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

          <aside className="admin-report-preview">
            <div className="admin-report-panel-head">
              <div>
                <h2>Report Preview</h2>
                <p>
                  {selectedReport
                    ? selectedReport.title
                    : "Select or generate a report"}
                </p>
              </div>
              <BarChart3 size={20} />
            </div>

            {!selectedReport ? (
              <div className="admin-report-empty">
                <FileText size={30} />
                <strong>No report selected</strong>
                <span>
                  Generate a new report or open one from the report history.
                </span>
              </div>
            ) : (
              <>
                <div className="admin-report-preview-actions">
                  <button
                    type="button"
                    onClick={() => downloadReportCSV(selectedReport)}
                  >
                    <BarChart3 size={15} /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => printReportPDF(selectedReport)}
                  >
                    <Upload size={15} /> PDF
                  </button>
                </div>

                <div className="admin-report-preview-body">
                  {Object.entries(preview || {}).map(([section, value]) => (
                    <div className="admin-report-preview-section" key={section}>
                      <h3>{section.replace(/_/g, " ")}</h3>
                      {Array.isArray(value) ? (
                        value.length ? (
                          value.slice(0, 10).map((item, index) => (
                            <div className="admin-report-preview-row" key={index}>
                              <span>
                                {item?.model || item?.name || `Item ${index + 1}`}
                              </span>
                              <strong>
                                {item?.requests ??
                                  item?.count ??
                                  item?.successful ??
                                  "—"}
                              </strong>
                            </div>
                          ))
                        ) : (
                          <span className="admin-report-muted">No data</span>
                        )
                      ) : value && typeof value === "object" ? (
                        Object.entries(value).map(([key, cell]) => (
                          <div className="admin-report-preview-row" key={key}>
                            <span>{key.replace(/_/g, " ")}</span>
                            <strong>
                              {typeof cell === "object"
                                ? JSON.stringify(cell)
                                : String(cell ?? "—")}
                            </strong>
                          </div>
                        ))
                      ) : (
                        <div className="admin-report-preview-row">
                          <span>Value</span>
                          <strong>{String(value ?? "—")}</strong>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </aside>
        </div>
      </section>
    );
  };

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
                  : activeSection === "conversations"
                    ? renderConversations()
                    : activeSection === "images"
                      ? renderImages()
                      : activeSection === "search"
                        ? renderWebSearch()
                        : activeSection === "analytics"
                          ? renderAnalytics()
                          : activeSection === "health"
                            ? renderSystemHealth()
                            : activeSection === "reports"
                              ? renderReports()
                              : activeSection === "settings"
                                ? renderSettings()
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
           CONVERSATIONS
        ================================================== */
        .admin-conversations-page { width: 100%; }
        .admin-conversation-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin-bottom:16px; }
        .admin-conversation-stats > div { display:grid; grid-template-columns:auto 1fr; gap:3px 10px; align-items:center; padding:15px 17px; border:1px solid #e5e7eb; border-radius:12px; background:#fff; }
        .admin-conversation-stats svg { grid-row:1 / 3; color:#2563eb; }
        .admin-conversation-stats span { color:#6b7280; font-size:10px; }
        .admin-conversation-stats strong { font-size:20px; }
        .admin-conversation-toolbar { display:grid; grid-template-columns:minmax(260px,1fr) repeat(3,150px) auto; gap:9px; margin-bottom:14px; }
        .admin-conversation-toolbar select { min-height:40px; padding:0 10px; border:1px solid #dbe1e8; border-radius:9px; background:#fff; color:#374151; font-size:11px; }
        .admin-conversation-card { overflow:hidden; border:1px solid #e5e7eb; border-radius:12px; background:#fff; }
        .admin-conversation-table td { vertical-align:middle; }
        .admin-conversation-prompt { min-width:240px; max-width:390px; }
        .admin-conversation-prompt strong, .admin-conversation-prompt span, .admin-conversation-mode { display:block; }
        .admin-conversation-prompt strong { margin-bottom:4px; font-size:11px; }
        .admin-conversation-prompt span { overflow:hidden; color:#4b5563; font-size:10px; text-overflow:ellipsis; white-space:nowrap; }
        .admin-conversation-mode { margin-top:5px; color:#6b7280; font-size:9px; }
        .admin-muted { color:#9ca3af; font-size:10px; }
        .admin-conversation-modal-backdrop { position:fixed; inset:0; z-index:100; display:grid; place-items:center; padding:20px; background:rgba(17,24,39,.58); backdrop-filter:blur(4px); }
        .admin-conversation-modal { width:min(920px,100%); max-height:90vh; overflow:auto; border-radius:16px; background:#f8fafc; box-shadow:0 24px 70px rgba(0,0,0,.25); }
        .admin-conversation-modal-head { position:sticky; top:0; z-index:2; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:20px 22px; border-bottom:1px solid #e5e7eb; background:rgba(255,255,255,.96); }
        .admin-conversation-modal-head h2 { margin:4px 0 0; font-size:19px; }
        .admin-conversation-modal-head > button { width:36px; height:36px; display:grid; place-items:center; border:1px solid #e5e7eb; border-radius:9px; background:#fff; cursor:pointer; }
        .admin-conversation-detail-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; padding:18px 22px 0; }
        .admin-conversation-detail-grid > div { padding:12px; border:1px solid #e5e7eb; border-radius:10px; background:#fff; }
        .admin-conversation-detail-grid span, .admin-conversation-detail-grid strong { display:block; }
        .admin-conversation-detail-grid span { margin-bottom:5px; color:#6b7280; font-size:9px; text-transform:uppercase; }
        .admin-conversation-detail-grid strong { overflow-wrap:anywhere; font-size:11px; }
        .admin-conversation-prompt-box { margin:12px 22px; padding:14px; border:1px solid #dbeafe; border-radius:11px; background:#eff6ff; }
        .admin-conversation-prompt-box span { color:#2563eb; font-size:9px; font-weight:800; text-transform:uppercase; }
        .admin-conversation-prompt-box p { margin:7px 0 0; color:#1f2937; font-size:12px; line-height:1.6; white-space:pre-wrap; }
        .admin-response-list { display:grid; gap:11px; padding:0 22px 20px; }
        .admin-response-card { padding:15px; border:1px solid #e5e7eb; border-radius:12px; background:#fff; }
        .admin-response-head { display:flex; align-items:center; justify-content:space-between; gap:12px; }
        .admin-response-head > div { display:flex; align-items:center; gap:7px; }
        .admin-response-head strong { font-size:12px; }
        .admin-response-head > span { padding:4px 7px; border-radius:999px; font-size:8px; font-weight:800; text-transform:uppercase; }
        .admin-response-head .success { background:#dcfce7; color:#166534; } .admin-response-head .failed { background:#fee2e2; color:#991b1b; }
        .admin-response-metrics { display:flex; flex-wrap:wrap; gap:12px; margin-top:11px; color:#6b7280; font-size:9px; }
        .admin-response-metrics strong { color:#111827; }
        .admin-score-chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:9px; }
        .admin-score-chips span { padding:5px 7px; border-radius:6px; background:#f3f4f6; color:#4b5563; font-size:8px; text-transform:capitalize; }
        .admin-response-text { margin-top:11px; padding:12px; border-radius:8px; background:#f8fafc; color:#374151; font-size:11px; line-height:1.65; white-space:pre-wrap; overflow-wrap:anywhere; }
        .admin-conversation-modal-footer { position:sticky; bottom:0; display:flex; justify-content:flex-end; gap:8px; padding:14px 22px; border-top:1px solid #e5e7eb; background:#fff; }
        .admin-delete-conversation-button { min-height:38px; padding:0 12px; display:inline-flex; align-items:center; gap:6px; border:1px solid #fecaca; border-radius:8px; background:#fff; color:#b91c1c; font-size:10px; font-weight:700; cursor:pointer; }
        @media (max-width:1100px) { .admin-conversation-toolbar { grid-template-columns:1fr 1fr 1fr; } .admin-conversation-toolbar .admin-user-search { grid-column:1 / -1; } .admin-conversation-stats { grid-template-columns:repeat(2,minmax(0,1fr)); } }
        @media (max-width:700px) { .admin-conversation-stats, .admin-conversation-detail-grid { grid-template-columns:1fr 1fr; } .admin-conversation-toolbar { grid-template-columns:1fr; } .admin-conversation-toolbar .admin-user-search { grid-column:auto; } .admin-conversation-modal-backdrop { padding:0; } .admin-conversation-modal { width:100%; height:100%; max-height:100vh; border-radius:0; } }
        @media (max-width:460px) { .admin-conversation-stats, .admin-conversation-detail-grid { grid-template-columns:1fr; } .admin-conversation-modal-footer { flex-direction:column; } .admin-conversation-modal-footer button { justify-content:center; } }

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

        /* ==================================================
           IMAGE MANAGEMENT
        ================================================== */

        .admin-images-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .admin-image-stats {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .admin-image-stats > div {
          min-height: 104px;
          padding: 18px;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          background: #ffffff;
          display: grid;
          grid-template-columns: auto 1fr;
          align-items: center;
          gap: 7px 10px;
          box-shadow:
            0 8px 24px
            rgba(15, 23, 42, 0.04);
        }

        .admin-image-stats svg {
          grid-row: 1 / span 2;
          color: #4f46e5;
        }

        .admin-image-stats span {
          color: #6b7280;
          font-size: 13px;
          font-weight: 600;
        }

        .admin-image-stats strong {
          color: #111827;
          font-size: 25px;
        }

        .admin-image-toolbar {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .admin-image-search {
          flex: 1;
          max-width: 620px;
        }

        .admin-image-grid {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .admin-image-card {
          overflow: hidden;
          border: 1px solid #e5e7eb;
          border-radius: 18px;
          background: #ffffff;
          box-shadow:
            0 10px 30px
            rgba(15, 23, 42, 0.05);
        }

        .admin-image-preview {
          width: 100%;
          height: 230px;
          padding: 0;
          border: 0;
          background: #eef2f7;
          cursor: pointer;
          display: block;
          overflow: hidden;
        }

        .admin-image-preview img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          transition:
            transform 180ms ease;
        }

        .admin-image-preview:hover img {
          transform: scale(1.025);
        }

        .admin-image-missing {
          width: 100%;
          height: 100%;
          min-height: 180px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #94a3b8;
          background: #f8fafc;
        }

        .admin-image-card-body {
          padding: 16px;
        }

        .admin-image-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 9px;
        }

        .admin-image-card-meta span {
          padding: 5px 9px;
          border-radius: 999px;
          background: #eef2ff;
          color: #4338ca;
          font-size: 11px;
          font-weight: 800;
        }

        .admin-image-card-meta small {
          color: #9ca3af;
        }

        .admin-image-card h3 {
          min-height: 42px;
          margin: 0;
          color: #111827;
          font-size: 14px;
          line-height: 1.5;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .admin-image-card p {
          margin: 8px 0 14px;
          color: #6b7280;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .admin-image-card-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .admin-image-card-actions button,
        .admin-image-card-actions a {
          min-height: 34px;
          padding: 0 10px;
          border: 1px solid #e5e7eb;
          border-radius: 9px;
          background: #ffffff;
          color: #374151;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
        }

        .admin-image-card-actions
        .admin-delete-user {
          margin-left: auto;
          color: #dc2626;
          border-color: #fecaca;
        }

        .admin-image-empty {
          min-height: 260px;
          padding: 30px;
          border: 1px dashed #d1d5db;
          border-radius: 18px;
          background: #ffffff;
          color: #6b7280;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
        }

        .admin-image-empty strong {
          color: #111827;
          font-size: 17px;
        }

        .admin-image-pagination {
          padding-top: 14px;
        }

        .admin-image-modal {
          max-width: 920px;
        }

        .admin-image-modal-content {
          padding: 20px;
          overflow-y: auto;
        }

        .admin-image-modal-preview {
          width: 100%;
          max-height: 500px;
          border-radius: 14px;
          overflow: hidden;
          background: #f3f4f6;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .admin-image-modal-preview img {
          width: 100%;
          max-height: 500px;
          object-fit: contain;
          display: block;
        }

        .admin-image-detail-grid {
          margin-top: 16px;
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .admin-image-detail-grid > div {
          min-width: 0;
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #f9fafb;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .admin-image-detail-grid span {
          color: #6b7280;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .admin-image-detail-grid strong {
          color: #111827;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .admin-image-open-link {
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        @media (max-width: 1100px) {
          .admin-image-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .admin-image-stats {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 680px) {
          .admin-image-grid,
          .admin-image-stats,
          .admin-image-detail-grid {
            grid-template-columns: 1fr;
          }

          .admin-image-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .admin-image-search {
            max-width: none;
          }

          .admin-image-preview {
            height: 210px;
          }
        }

        /* ==================================================
           WEB SEARCH
        ================================================== */

        .admin-web-search-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .admin-web-search-stats {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
        }

        .admin-web-stat {
          min-width: 0;
          padding: 17px;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          background: #ffffff;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
          display: grid;
          grid-template-columns: auto 1fr;
          column-gap: 10px;
          row-gap: 3px;
        }

        .admin-web-stat-icon {
          grid-row: 1 / span 3;
          width: 38px;
          height: 38px;
          border-radius: 11px;
          background: #f3f4f6;
          color: #374151;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .admin-web-stat.primary .admin-web-stat-icon {
          background: #eef2ff;
          color: #4f46e5;
        }

        .admin-web-stat.success .admin-web-stat-icon {
          background: #ecfdf5;
          color: #059669;
        }

        .admin-web-stat.failed .admin-web-stat-icon {
          background: #fef2f2;
          color: #dc2626;
        }

        .admin-web-stat > span {
          color: #6b7280;
          font-size: 12px;
          font-weight: 700;
        }

        .admin-web-stat > strong {
          color: #111827;
          font-size: 23px;
          line-height: 1.1;
        }

        .admin-web-stat > small {
          color: #9ca3af;
          font-size: 11px;
        }

        .admin-web-search-toolbar {
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          background: #ffffff;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .admin-web-search-input {
          flex: 1 1 330px;
          max-width: none;
        }

        .admin-web-search-toolbar select {
          min-height: 40px;
          padding: 0 34px 0 12px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          background: #ffffff;
          color: #374151;
          outline: none;
        }

        .admin-web-clear-button {
          min-height: 40px;
          padding: 0 14px;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          background: #ffffff;
          color: #6b7280;
          cursor: pointer;
          font-weight: 700;
        }

        .admin-web-search-summary {
          margin-top: -7px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: #6b7280;
          font-size: 12px;
        }

        .admin-web-search-summary > div {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #374151;
          font-weight: 700;
        }

        .admin-web-search-card {
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          background: #ffffff;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }

        .admin-web-search-table {
          min-width: 1050px;
        }

        .admin-web-user-prompt {
          min-width: 220px;
          max-width: 330px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .admin-web-user-prompt strong {
          color: #111827;
          font-size: 13px;
        }

        .admin-web-user-prompt span {
          color: #6b7280;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .admin-web-query {
          max-width: 270px;
          color: #374151;
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .admin-web-provider {
          display: inline-flex;
          padding: 5px 9px;
          border-radius: 999px;
          background: #f3f4f6;
          color: #4b5563;
          font-size: 11px;
          font-weight: 800;
          text-transform: capitalize;
        }

        .admin-web-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 9px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          text-transform: capitalize;
          white-space: nowrap;
        }

        .admin-web-status > span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
        }

        .admin-web-status.success {
          background: #ecfdf5;
          color: #047857;
        }

        .admin-web-status.failed {
          background: #fef2f2;
          color: #b91c1c;
        }

        .admin-web-status.other {
          background: #fffbeb;
          color: #b45309;
        }

        .admin-web-view-button {
          min-height: 34px;
          padding: 0 10px;
          border: 1px solid #e5e7eb;
          border-radius: 9px;
          background: #ffffff;
          color: #374151;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 800;
        }

        .admin-web-view-button:hover {
          border-color: #c7d2fe;
          background: #eef2ff;
          color: #4338ca;
        }

        .admin-web-empty {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #9ca3af;
        }

        .admin-web-empty strong {
          color: #374151;
          font-size: 15px;
        }

        .admin-web-empty span {
          max-width: 440px;
          font-size: 12px;
          font-weight: 400;
        }

        .admin-web-search-modal {
          width: min(920px, calc(100vw - 32px));
          max-width: 920px;
        }

        .admin-web-detail-body {
          padding: 20px;
          overflow-y: auto;
        }

        .admin-web-detail-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .admin-web-detail-grid > div {
          min-width: 0;
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #f9fafb;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .admin-web-detail-grid span,
        .admin-web-detail-section > span {
          color: #6b7280;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .admin-web-detail-grid strong {
          color: #111827;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .admin-web-detail-section {
          margin-top: 12px;
          padding: 14px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #ffffff;
        }

        .admin-web-detail-section p {
          margin: 7px 0 0;
          color: #374151;
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .admin-web-detail-section.error {
          border-color: #fecaca;
          background: #fff7f7;
        }

        .admin-web-detail-section.error p {
          color: #b91c1c;
        }

        .admin-web-results-head {
          margin-top: 20px;
          padding-top: 18px;
          border-top: 1px solid #e5e7eb;
        }

        .admin-web-results-head h3 {
          margin: 4px 0 0;
          color: #111827;
          font-size: 17px;
        }

        .admin-web-source-list {
          margin-top: 12px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .admin-web-source-card {
          padding: 13px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #ffffff;
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr);
          gap: 10px;
        }

        .admin-web-source-number {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: #eef2ff;
          color: #4338ca;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 900;
        }

        .admin-web-source-card strong {
          display: block;
          color: #111827;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .admin-web-source-card p {
          margin: 5px 0;
          color: #6b7280;
          font-size: 12px;
          line-height: 1.5;
        }

        .admin-web-source-card a {
          display: block;
          margin-top: 5px;
          color: #4f46e5;
          font-size: 11px;
          text-decoration: none;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .admin-web-source-empty {
          min-height: 90px;
          border: 1px dashed #d1d5db;
          border-radius: 12px;
          color: #9ca3af;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-size: 12px;
        }

        @media (max-width: 1200px) {
          .admin-web-search-stats {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 800px) {
          .admin-web-search-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-web-detail-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-web-search-summary {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (max-width: 560px) {
          .admin-web-search-stats,
          .admin-web-detail-grid {
            grid-template-columns: 1fr;
          }

          .admin-web-search-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .admin-web-search-toolbar select,
          .admin-web-clear-button,
          .admin-web-search-toolbar .admin-filter-button {
            width: 100%;
          }
        }

        .admin-analytics-control-panel {
          padding: 16px;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 5px 18px rgba(15, 23, 42, 0.04);
        }

        .admin-analytics-control-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }

        .admin-analytics-control-heading > div {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .admin-analytics-control-heading strong {
          color: #0f172a;
          font-size: 14px;
        }

        .admin-analytics-control-heading span {
          color: #64748b;
          font-size: 12px;
        }

        .admin-analytics-controls {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
          align-items: end;
        }

        .admin-analytics-controls label {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-analytics-controls label > span {
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
        }

        .admin-analytics-controls select {
          width: 100%;
          min-height: 39px;
          padding: 0 10px;
          border: 1px solid #dbe3ef;
          border-radius: 9px;
          background: #fff;
          color: #24324a;
          font: inherit;
          outline: none;
        }

        .admin-analytics-check {
          min-height: 39px;
          flex-direction: row !important;
          align-items: center;
          padding: 0 11px;
          border: 1px solid #dbe3ef;
          border-radius: 9px;
        }

        .admin-analytics-check input {
          accent-color: #2563eb;
        }

        .admin-analytics-check span {
          font-size: 12px !important;
        }

        .admin-analytics-pie-layout {
          min-height: 270px;
          display: grid;
          grid-template-columns: minmax(180px, 0.8fr) minmax(220px, 1fr);
          align-items: center;
          gap: 30px;
        }

        .admin-analytics-donut {
          --analytics-pie-1: #2563eb;
          --analytics-pie-2: #7c3aed;
          --analytics-pie-3: #0891b2;
          --analytics-pie-4: #16a34a;
          --analytics-pie-5: #ea580c;
          --analytics-pie-6: #dc2626;
          width: min(220px, 80%);
          aspect-ratio: 1;
          margin: auto;
          display: grid;
          place-items: center;
          border-radius: 50%;
        }

        .admin-analytics-donut > div {
          width: 58%;
          aspect-ratio: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #fff;
          box-shadow: inset 0 0 0 1px #eef2f7;
        }

        .admin-analytics-donut strong {
          color: #0f172a;
          font-size: 24px;
        }

        .admin-analytics-donut span {
          color: #64748b;
          font-size: 11px;
        }

        .admin-analytics-pie-legend {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .admin-analytics-pie-legend > div {
          display: grid;
          grid-template-columns: 10px minmax(0, 1fr) auto;
          align-items: center;
          gap: 9px;
          padding: 10px 0;
          border-bottom: 1px solid #eef2f7;
          color: #475569;
          font-size: 12px;
        }

        .admin-analytics-pie-legend i {
          width: 9px;
          height: 9px;
          border-radius: 50%;
        }

        .analytics-pie-color-1 { background: #2563eb; }
        .analytics-pie-color-2 { background: #7c3aed; }
        .analytics-pie-color-3 { background: #0891b2; }
        .analytics-pie-color-4 { background: #16a34a; }
        .analytics-pie-color-5 { background: #ea580c; }
        .analytics-pie-color-6 { background: #dc2626; }

        .admin-analytics-manual-bars {
          max-height: 330px;
          overflow: auto;
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding: 4px 2px;
        }

        .admin-analytics-manual-bar-row {
          display: grid;
          grid-template-columns: 60px minmax(100px, 1fr) 55px;
          align-items: center;
          gap: 10px;
          color: #64748b;
          font-size: 11px;
        }

        .admin-analytics-manual-bar-row > div {
          height: 11px;
          overflow: hidden;
          border-radius: 999px;
          background: #eef2f7;
        }

        .admin-analytics-manual-bar-row i {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: #2563eb;
        }

        .admin-analytics-manual-bar-row strong {
          color: #334155;
          text-align: right;
        }

        .admin-analytics-timeline {
          overflow-x: auto;
          padding: 8px 0 0;
        }

        .admin-analytics-timeline-track {
          min-width: max-content;
          height: 275px;
          display: flex;
          align-items: stretch;
          gap: 7px;
          padding: 0 4px;
          border-bottom: 1px solid #e2e8f0;
        }

        .admin-analytics-timeline-point {
          width: 36px;
          display: grid;
          grid-template-rows: 22px 1fr 38px;
          align-items: end;
          justify-items: center;
          gap: 4px;
        }

        .admin-analytics-timeline-point b {
          color: #334155;
          font-size: 9px;
        }

        .admin-analytics-timeline-point > div {
          width: 100%;
          height: 200px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          border-bottom: 1px dashed #cbd5e1;
        }

        .admin-analytics-timeline-point i {
          width: 8px;
          min-height: 3px;
          border-radius: 6px 6px 0 0;
          background: #2563eb;
        }

        .admin-analytics-timeline-point small {
          color: #94a3b8;
          font-size: 9px;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
        }

        @media (max-width: 1100px) {
          .admin-analytics-controls {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 720px) {
          .admin-analytics-controls {
            grid-template-columns: 1fr 1fr;
          }

          .admin-analytics-pie-layout {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 480px) {
          .admin-analytics-controls {
            grid-template-columns: 1fr;
          }
        }

        /* =====================================================
           ANALYTICS
        ===================================================== */

        .admin-analytics-page {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .admin-analytics-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .admin-analytics-actions select {
          min-height: 42px;
          padding: 0 38px 0 13px;
          border: 1px solid #dbe3ef;
          border-radius: 10px;
          background: #fff;
          color: #24324a;
          font: inherit;
          outline: none;
        }

        .admin-analytics-period {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #64748b;
          font-size: 13px;
        }

        .admin-analytics-stat-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 14px;
        }

        .admin-analytics-stat-card {
          min-width: 0;
          padding: 18px;
          border: 1px solid #e5eaf2;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 5px 18px rgba(15, 23, 42, 0.04);
        }

        .admin-analytics-stat-card > svg {
          margin-bottom: 15px;
          color: #2563eb;
        }

        .admin-analytics-stat-card > span,
        .admin-analytics-stat-card > small {
          display: block;
          color: #64748b;
        }

        .admin-analytics-stat-card > span {
          margin-bottom: 6px;
          font-size: 13px;
          font-weight: 600;
        }

        .admin-analytics-stat-card > strong {
          display: block;
          margin-bottom: 5px;
          color: #0f172a;
          font-size: 25px;
        }

        .admin-analytics-stat-card > small {
          font-size: 11px;
          line-height: 1.45;
        }

        .admin-analytics-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.65fr) minmax(300px, 0.85fr);
          gap: 18px;
        }

        .admin-analytics-wide {
          min-width: 0;
        }

        .admin-analytics-empty {
          min-height: 150px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: #64748b;
          text-align: center;
        }

        .admin-analytics-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin: 4px 0 18px;
          color: #64748b;
          font-size: 12px;
        }

        .admin-analytics-legend span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .admin-analytics-legend i {
          width: 9px;
          height: 9px;
          border-radius: 3px;
          background: #2563eb;
        }

        .admin-analytics-legend .legend-images {
          background: #7c3aed;
        }

        .admin-analytics-legend .legend-searches {
          background: #0891b2;
        }

        .admin-analytics-legend .legend-users {
          background: #16a34a;
        }

        .admin-analytics-chart {
          min-height: 250px;
          display: flex;
          align-items: stretch;
          gap: 6px;
          overflow-x: auto;
          padding: 10px 2px 2px;
          border-bottom: 1px solid #e5eaf2;
        }

        .admin-analytics-day {
          min-width: 26px;
          flex: 1 0 26px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          gap: 7px;
        }

        .admin-analytics-bars {
          height: 205px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 2px;
        }

        .admin-analytics-bars span {
          width: 5px;
          min-height: 2px;
          border-radius: 4px 4px 0 0;
          background: #2563eb;
        }

        .admin-analytics-bars .bar-images {
          background: #7c3aed;
        }

        .admin-analytics-bars .bar-searches {
          background: #0891b2;
        }

        .admin-analytics-bars .bar-users {
          background: #16a34a;
        }

        .admin-analytics-day small {
          min-height: 32px;
          color: #94a3b8;
          font-size: 9px;
          text-align: center;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
        }

        .admin-analytics-feature {
          min-height: 250px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .admin-analytics-feature .admin-model-icon {
          margin-bottom: 15px;
        }

        .admin-analytics-feature > strong {
          color: #0f172a;
          font-size: 20px;
        }

        .admin-analytics-feature > span {
          margin-top: 5px;
          color: #64748b;
          font-size: 12px;
        }

        .admin-analytics-feature > div:last-child {
          margin-top: 20px;
          display: flex;
          flex-direction: column;
        }

        .admin-analytics-feature b {
          color: #2563eb;
          font-size: 28px;
        }

        .admin-analytics-feature small {
          color: #64748b;
        }

        .admin-analytics-model-list {
          display: flex;
          flex-direction: column;
          gap: 17px;
        }

        .admin-analytics-model-row {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .admin-analytics-model-title,
        .admin-analytics-model-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .admin-analytics-model-title > div {
          min-width: 0;
          display: flex;
          flex-direction: column;
        }

        .admin-analytics-model-title strong {
          overflow: hidden;
          color: #0f172a;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .admin-analytics-model-title span,
        .admin-analytics-model-meta {
          color: #64748b;
          font-size: 11px;
        }

        .admin-analytics-progress {
          height: 7px;
          overflow: hidden;
          border-radius: 999px;
          background: #eef2f7;
        }

        .admin-analytics-progress span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: #2563eb;
        }

        .admin-analytics-user-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .admin-analytics-user-grid > div {
          padding: 14px;
          border: 1px solid #e5eaf2;
          border-radius: 11px;
          background: #f8fafc;
        }

        .admin-analytics-user-grid strong,
        .admin-analytics-user-grid span {
          display: block;
        }

        .admin-analytics-user-grid strong {
          color: #0f172a;
          font-size: 20px;
        }

        .admin-analytics-user-grid span {
          margin-top: 3px;
          color: #64748b;
          font-size: 12px;
        }

        .admin-analytics-breakdown {
          margin-top: 20px;
        }

        .admin-analytics-breakdown h3 {
          margin: 0 0 10px;
          color: #334155;
          font-size: 13px;
        }

        .admin-analytics-breakdown > div {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #eef2f7;
          color: #475569;
          font-size: 13px;
          text-transform: capitalize;
        }

        @media (max-width: 1250px) {
          .admin-analytics-stat-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 900px) {
          .admin-analytics-grid {
            grid-template-columns: 1fr;
          }

          .admin-analytics-actions {
            width: 100%;
            align-items: stretch;
          }
        }

        @media (max-width: 680px) {
          .admin-analytics-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-analytics-actions {
            flex-direction: column;
          }

          .admin-analytics-actions select,
          .admin-analytics-actions .admin-refresh-button {
            width: 100%;
          }
        }

        @media (max-width: 430px) {
          .admin-analytics-stat-grid,
          .admin-analytics-user-grid {
            grid-template-columns: 1fr;
          }
        }

        /* ==================================================
           SYSTEM HEALTH
        ================================================== */

        .admin-system-health-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .admin-health-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .admin-health-actions select {
          min-height: 40px;
          padding: 0 12px;
          border: 1px solid #dbe2ea;
          border-radius: 9px;
          background: #fff;
          color: #334155;
          outline: none;
        }

        .admin-health-hero {
          display: grid;
          grid-template-columns: auto 1fr auto;
          align-items: center;
          gap: 16px;
          padding: 22px;
          border: 1px solid #dbe2ea;
          border-radius: 15px;
          background: #fff;
        }

        .admin-health-hero.operational {
          border-color: #bbf7d0;
          background: #f0fdf4;
        }

        .admin-health-hero.degraded {
          border-color: #fde68a;
          background: #fffbeb;
        }

        .admin-health-hero.down {
          border-color: #fecaca;
          background: #fef2f2;
        }

        .admin-health-hero-icon {
          display: grid;
          width: 54px;
          height: 54px;
          place-items: center;
          border-radius: 14px;
          background: #fff;
          color: #2563eb;
          box-shadow: 0 5px 18px rgba(15, 23, 42, 0.08);
        }

        .admin-health-hero span,
        .admin-health-hero p {
          color: #64748b;
        }

        .admin-health-hero h2 {
          margin: 3px 0;
          color: #0f172a;
          font-size: 24px;
        }

        .admin-health-hero p {
          margin: 0;
          font-size: 12px;
        }

        .admin-health-hero-time {
          text-align: right;
        }

        .admin-health-hero-time strong {
          display: block;
          margin-top: 4px;
          color: #0f172a;
          font-size: 20px;
        }

        .admin-health-summary-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 12px;
        }

        .admin-health-summary-grid article {
          padding: 16px;
          border: 1px solid #e5eaf2;
          border-radius: 12px;
          background: #fff;
        }

        .admin-health-summary-grid article svg {
          margin-bottom: 12px;
          color: #2563eb;
        }

        .admin-health-summary-grid span,
        .admin-health-summary-grid strong {
          display: block;
        }

        .admin-health-summary-grid span {
          color: #64748b;
          font-size: 12px;
        }

        .admin-health-summary-grid strong {
          margin-top: 5px;
          color: #0f172a;
          font-size: 20px;
        }

        .admin-health-layout {
          display: grid;
          grid-template-columns: minmax(0, 2fr) minmax(250px, 0.75fr);
          gap: 18px;
        }

        .admin-health-service-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .admin-health-service-card {
          padding: 15px;
          border: 1px solid #e5eaf2;
          border-radius: 12px;
          background: #f8fafc;
        }

        .admin-health-service-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .admin-health-service-icon {
          display: grid;
          width: 36px;
          height: 36px;
          place-items: center;
          border-radius: 10px;
          background: #fff;
          color: #2563eb;
        }

        .admin-health-service-card h3 {
          margin: 12px 0 4px;
          color: #0f172a;
          font-size: 14px;
        }

        .admin-health-service-card p {
          min-height: 34px;
          margin: 0;
          color: #64748b;
          font-size: 11px;
          line-height: 1.5;
        }

        .admin-health-service-card small {
          display: block;
          margin-top: 9px;
          color: #475569;
        }

        .admin-health-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 8px;
          border-radius: 999px;
          background: #f1f5f9;
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
        }

        .admin-health-pill i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
        }

        .admin-health-pill.online {
          background: #dcfce7;
          color: #15803d;
        }

        .admin-health-pill.degraded {
          background: #fef3c7;
          color: #b45309;
        }

        .admin-health-pill.offline {
          background: #fee2e2;
          color: #b91c1c;
        }

        .admin-health-runtime-list > div {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid #eef2f7;
        }

        .admin-health-runtime-list > div:last-child {
          border-bottom: 0;
        }

        .admin-health-runtime-list span {
          color: #64748b;
          font-size: 12px;
        }

        .admin-health-runtime-list strong {
          color: #0f172a;
          font-size: 12px;
          text-align: right;
        }

        .admin-health-chart {
          display: flex;
          align-items: flex-end;
          gap: 3px;
          height: 210px;
          padding: 18px 8px 0;
          border-bottom: 1px solid #dbe2ea;
          background:
            linear-gradient(to bottom, #eef2f7 1px, transparent 1px);
          background-size: 100% 25%;
        }

        .admin-health-chart-column {
          display: flex;
          flex: 1 1 0;
          align-items: flex-end;
          height: 100%;
          min-width: 2px;
        }

        .admin-health-chart-bar {
          display: block;
          width: 100%;
          min-height: 6px;
          border-radius: 4px 4px 0 0;
          background: #2563eb;
        }

        .admin-health-chart-bar.degraded {
          background: #d97706;
        }

        .admin-health-chart-bar.down {
          background: #dc2626;
        }

        .admin-health-chart-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 10px;
          color: #64748b;
          font-size: 10px;
        }

        .admin-health-chart-footer strong {
          color: #475569;
        }

        .admin-health-empty {
          display: grid;
          min-height: 180px;
          place-items: center;
          color: #64748b;
          font-size: 13px;
        }

        @media (max-width: 1200px) {
          .admin-health-summary-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .admin-health-layout {
            grid-template-columns: 1fr;
          }
        }


        /* =====================================================
           REPORTS
        ===================================================== */
        .admin-reports-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .admin-report-controls {
          display: flex;
          align-items: end;
          gap: 12px;
          flex-wrap: wrap;
          padding: 16px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
        }

        .admin-report-controls > div {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 180px;
        }

        .admin-report-controls label {
          font-size: 12px;
          font-weight: 700;
          color: #6b7280;
        }

        .admin-report-controls select {
          height: 40px;
          padding: 0 12px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          background: #ffffff;
          color: #111827;
          outline: none;
        }

        .admin-report-generate {
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0 16px;
          border: 0;
          border-radius: 10px;
          background: #111827;
          color: #ffffff;
          font-weight: 700;
          cursor: pointer;
        }

        .admin-report-generate:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .admin-report-summary-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .admin-report-summary-grid article {
          min-height: 132px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 18px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
        }

        .admin-report-summary-grid article > svg {
          color: #4f46e5;
        }

        .admin-report-summary-grid article span,
        .admin-report-summary-grid article small {
          color: #6b7280;
        }

        .admin-report-summary-grid article strong {
          font-size: 26px;
          color: #111827;
        }

        .admin-report-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.55fr) minmax(320px, .8fr);
          gap: 16px;
          align-items: start;
        }

        .admin-report-panel,
        .admin-report-preview {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          overflow: hidden;
        }

        .admin-report-panel-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 18px;
          border-bottom: 1px solid #eef0f3;
        }

        .admin-report-panel-head h2 {
          margin: 0 0 4px;
          font-size: 17px;
        }

        .admin-report-panel-head p {
          margin: 0;
          color: #6b7280;
          font-size: 13px;
        }

        .admin-report-table-scroll {
          overflow-x: auto;
        }

        .admin-report-type {
          display: inline-flex;
          padding: 5px 9px;
          border-radius: 999px;
          background: #eef2ff;
          color: #4338ca;
          font-size: 12px;
          font-weight: 700;
          text-transform: capitalize;
        }

        .admin-report-preview {
          position: sticky;
          top: 16px;
        }

        .admin-report-preview-actions {
          display: flex;
          gap: 8px;
          padding: 12px 18px;
          border-bottom: 1px solid #eef0f3;
        }

        .admin-report-preview-actions button {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 11px;
          border: 1px solid #d1d5db;
          border-radius: 9px;
          background: #ffffff;
          cursor: pointer;
          font-weight: 700;
        }

        .admin-report-empty {
          min-height: 300px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 28px;
          text-align: center;
          color: #6b7280;
        }

        .admin-report-preview-body {
          max-height: 620px;
          overflow: auto;
          padding: 16px 18px 20px;
        }

        .admin-report-preview-section {
          margin-bottom: 18px;
        }

        .admin-report-preview-section h3 {
          margin: 0 0 8px;
          font-size: 13px;
          text-transform: capitalize;
          color: #374151;
        }

        .admin-report-preview-row {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          padding: 8px 0;
          border-bottom: 1px solid #f1f5f9;
          font-size: 12px;
        }

        .admin-report-preview-row span {
          color: #6b7280;
          text-transform: capitalize;
        }

        .admin-report-preview-row strong {
          max-width: 58%;
          text-align: right;
          overflow-wrap: anywhere;
        }

        .admin-report-muted {
          color: #9ca3af;
          font-size: 12px;
        }


        /* =====================================================
           SETTINGS
        ===================================================== */

        .admin-settings-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .admin-settings-heading-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .admin-settings-secondary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 40px;
          padding: 9px 14px;
          border: 1px solid #d1d5db;
          border-radius: 10px;
          background: #ffffff;
          color: #374151;
          cursor: pointer;
          font-weight: 700;
        }

        .admin-settings-secondary-button:hover:not(:disabled) {
          background: #f8fafc;
        }

        .admin-settings-secondary-button:disabled,
        .admin-settings-page button:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }

        .admin-settings-success {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border: 1px solid #bbf7d0;
          border-radius: 12px;
          background: #f0fdf4;
          color: #166534;
          font-size: 13px;
          font-weight: 700;
        }

        .admin-settings-loading {
          min-height: 260px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          background: #ffffff;
          color: #6b7280;
        }

        .admin-settings-meta {
          display: flex;
          align-items: center;
          gap: 10px 24px;
          flex-wrap: wrap;
          padding: 12px 16px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #ffffff;
          color: #6b7280;
          font-size: 12px;
        }

        .admin-settings-meta strong {
          color: #1f2937;
          font-weight: 700;
        }

        .admin-settings-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .admin-settings-card {
          padding: 20px;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          background: #ffffff;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .admin-settings-card-wide {
          grid-column: 1 / -1;
        }

        .admin-settings-card-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding-bottom: 16px;
          margin-bottom: 16px;
          border-bottom: 1px solid #eef0f3;
        }

        .admin-settings-card-icon {
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #f3f4f6;
          color: #111827;
        }

        .admin-settings-card h2 {
          margin: 0;
          font-size: 16px;
          color: #111827;
        }

        .admin-settings-card-header p {
          margin: 4px 0 0;
          color: #6b7280;
          font-size: 12px;
          line-height: 1.45;
        }

        .admin-settings-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin-bottom: 15px;
          color: #374151;
          font-size: 12px;
          font-weight: 700;
        }

        .admin-settings-field input,
        .admin-settings-field select {
          width: 100%;
          min-height: 41px;
          padding: 9px 11px;
          border: 1px solid #d1d5db;
          border-radius: 9px;
          outline: none;
          background: #ffffff;
          color: #111827;
          font: inherit;
          font-weight: 500;
        }

        .admin-settings-field input:focus,
        .admin-settings-field select:focus {
          border-color: #9ca3af;
          box-shadow: 0 0 0 3px rgba(156, 163, 175, 0.14);
        }

        .admin-settings-toggle-row {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          gap: 16px;
          padding: 13px 0;
          border-bottom: 1px solid #f1f5f9;
          cursor: pointer;
        }

        .admin-settings-toggle-row:last-child {
          border-bottom: 0;
        }

        .admin-settings-toggle-row > div {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .admin-settings-toggle-row strong {
          color: #1f2937;
          font-size: 13px;
        }

        .admin-settings-toggle-row div span {
          color: #6b7280;
          font-size: 11px;
          line-height: 1.4;
        }

        .admin-settings-toggle-row input {
          position: absolute;
          opacity: 0;
          pointer-events: none;
        }

        .admin-settings-switch {
          width: 42px;
          height: 24px;
          padding: 3px;
          border-radius: 999px;
          background: #d1d5db;
          transition: 160ms ease;
        }

        .admin-settings-switch span {
          display: block;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
          transition: 160ms ease;
        }

        .admin-settings-toggle-row input:checked + .admin-settings-switch {
          background: #111827;
        }

        .admin-settings-toggle-row input:checked + .admin-settings-switch span {
          transform: translateX(18px);
        }

        .admin-settings-limit-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        @media (max-width: 1100px) {
          .admin-settings-limit-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-report-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-report-layout {
            grid-template-columns: 1fr;
          }

          .admin-report-preview {
            position: static;
          }
        }

        @media (max-width: 620px) {
          .admin-settings-grid,
          .admin-settings-limit-grid {
            grid-template-columns: 1fr;
          }

          .admin-settings-card-wide {
            grid-column: auto;
          }

          .admin-settings-heading-actions,
          .admin-settings-heading-actions button {
            width: 100%;
          }

          .admin-report-summary-grid {
            grid-template-columns: 1fr;
          }

          .admin-report-controls > div,
          .admin-report-generate {
            width: 100%;
          }
        }

        @media (max-width: 760px) {
          .admin-health-actions {
            width: 100%;
            flex-direction: column;
            align-items: stretch;
          }

          .admin-health-actions select,
          .admin-health-actions .admin-refresh-button {
            width: 100%;
          }

          .admin-health-hero {
            grid-template-columns: auto 1fr;
          }

          .admin-health-hero-time {
            grid-column: 1 / -1;
            text-align: left;
          }

          .admin-health-summary-grid,
          .admin-health-service-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 480px) {
          .admin-health-summary-grid,
          .admin-health-service-grid {
            grid-template-columns: 1fr;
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
