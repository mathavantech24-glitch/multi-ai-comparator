import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";
import "../Workspace.css";
import { Sparkles, Plus, Search, PanelLeft, X, ArrowUp, ArrowUpRight, BookOpen, Code2, Layers, PenLine, ImagePlus, BarChart3, Globe, Library, Star, Trash2, Edit3, WandSparkles, Save, CircleHelp, ShieldCheck, FileText, Keyboard, Info, Bug, ChevronRight } from "lucide-react";
import MarkdownRenderer from "../components/MarkdownRenderer";
import CitationText from "../components/CitationText";
import ResponseActions from "../components/ResponseActions";
import VoiceInput from "../components/VoiceInput";
import ImageCreator from "../components/ImageCreator";
import ImageHistory from "../components/ImageHistory";
import WebSearchToggle from "../components/WebSearchToggle";
// =========================================================
// API
// =========================================================
const API_URL = (import.meta.env.VITE_API_URL || "https://multi-ai-comparator-api.onrender.com").replace(/\/$/, "");
// =========================================================
// MODELS
// =========================================================
const MODEL_OPTIONS = [
  {
    id: "compare",
    name: "Compare All",
    icon: "✦",
  },
  {
    id: "auto",
    name: "Auto Select",
    icon: "⚡",
  },
  {
    id: "gemini",
    name: "Gemini",
    icon: "G",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    icon: "D",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    icon: "O",
  },
  {
    id: "qwen",
    name: "Qwen",
    icon: "Q",
  },
];

const WORKSPACE_LAYOUTS = [
  {
    id: "classic",
    name: "Classic",
    description: "Balanced sidebar workspace",
  },
  {
    id: "modern",
    name: "Modern",
    description: "Floating glass workspace",
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Distraction-free AI chat",
  },
  {
    id: "professional",
    name: "Professional",
    description: "Dense productivity console",
  },
  {
    id: "dashboard",
    name: "Dashboard",
    description: "Wide command-center layout",
  },
];
// =========================================================
// WORKSPACE
// =========================================================
function Workspace() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [workspaceLayout, setWorkspaceLayout] = useState(() => {
    const savedLayout =
      localStorage.getItem("workspace_ui_layout") ||
      localStorage.getItem("workspace_layout");

    return WORKSPACE_LAYOUTS.some((layout) => layout.id === savedLayout)
      ? savedLayout
      : "classic";
  });
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);

  const changeWorkspaceLayout = (layoutId) => {
    setWorkspaceLayout(layoutId);
    localStorage.setItem("workspace_ui_layout", layoutId);
    setShowLayoutMenu(false);
  };
  useEffect(() => {
    const onEscape = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        setShowTools(false);
        setShowModels(false);
        setShowProfile(false);
        setShowLayoutMenu(false);
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, []);
  // =======================================================
  // CHAT STATES
  // =======================================================
  const [prompt, setPrompt] =
    useState("");
  const [
    selectedModel,
    setSelectedModel,
  ] = useState("compare");
  const [messages, setMessages] =
    useState([]);
  const [history, setHistory] =
    useState([]);
  const [loading, setLoading] =
    useState(false);
  const [
    historyLoading,
    setHistoryLoading,
  ] = useState(false);
  const [error, setError] =
    useState("");
  // =======================================================
  // MENU STATES
  const [
    showImageCreator,
    setShowImageCreator,
  ] = useState(false);
  const [
    showImageHistory,
    setShowImageHistory,
  ] = useState(false);
  const [
    imageRecents,
    setImageRecents,
  ] = useState([]);
  const [
    imageRecentsLoading,
    setImageRecentsLoading,
  ] = useState(false);
  const [
    selectedHistoryImageId,
    setSelectedHistoryImageId,
  ] = useState("");
  const [
    webSearchEnabled,
    setWebSearchEnabled,
  ] = useState(false);
  // =======================================================
  // PROMPT LIBRARY + PROMPT ENHANCER STATES
  // =======================================================
  const [showPromptLibrary, setShowPromptLibrary] = useState(false);
  const [promptLibrary, setPromptLibrary] = useState([]);
  const [promptLibraryLoading, setPromptLibraryLoading] = useState(false);
  const [promptLibrarySearch, setPromptLibrarySearch] = useState("");
  const [promptLibraryCategory, setPromptLibraryCategory] = useState("All");
  const [promptEditor, setPromptEditor] = useState(null);
  const [promptEditorTitle, setPromptEditorTitle] = useState("");
  const [promptEditorText, setPromptEditorText] = useState("");
  const [promptEditorCategory, setPromptEditorCategory] = useState("General");
  const [promptSaving, setPromptSaving] = useState(false);

  const [enhancingPrompt, setEnhancingPrompt] = useState(false);
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [showEnhancedPrompt, setShowEnhancedPrompt] = useState(false);
  // HELP CENTER
  const [showHelpMenu, setShowHelpMenu] = useState(false);
  const [helpPage, setHelpPage] = useState(null);
// =======================================================
  const [
    showModels,
    setShowModels,
  ] = useState(false);
  const [
    showTools,
    setShowTools,
  ] = useState(false);
  const [
    showProfile,
    setShowProfile,
  ] = useState(false);
  const [
    showOtherResponses,
    setShowOtherResponses,
  ] = useState({});
  // =======================================================
  // ATTACHMENT STATES
  // =======================================================
  const [
    attachment,
    setAttachment,
  ] = useState(null);
  const [
    uploading,
    setUploading,
  ] = useState(false);
  const [
    uploadProgress,
    setUploadProgress,
  ] = useState("");
  const [
    uploadError,
    setUploadError,
  ] = useState("");
  // =======================================================
  // USER
  // =======================================================
  const [user, setUser] =
    useState(() => {
      try {
        const savedUser =
          localStorage.getItem(
            "user"
          );
        return savedUser
          ? JSON.parse(savedUser)
          : null;
      } catch {
        return null;
      }
    });
  // =======================================================
  // REFERENCES
  // =======================================================
  const textareaRef =
    useRef(null);
  const messagesEndRef =
    useRef(null);
  const fileInputRef =
    useRef(null);
  const imageInputRef =
    useRef(null);
  // =======================================================
  // CURRENT MODEL
  // =======================================================
  const selectedModelInfo =
    useMemo(() => {
      return (
        MODEL_OPTIONS.find(
          (model) =>
            model.id ===
            selectedModel
        ) || MODEL_OPTIONS[0]
      );
    }, [selectedModel]);
  // =======================================================
  // TOKEN
  // =======================================================
  const getToken = () => {
    return localStorage.getItem(
      "access_token"
    );
  };
  // =======================================================
  // AUTH FETCH
  // Supports JSON + FormData
  // =======================================================
  const authFetch = async (
    url,
    options = {}
  ) => {
    const token = getToken();
    if (!token) {
      navigate(
        "/login",
        {
          replace: true,
        }
      );
      throw new Error(
        "Please sign in again."
      );
    }
    const isFormData =
      options.body instanceof
      FormData;
    const headers = {
      Authorization:
        `Bearer ${token}`,
      ...(options.headers || {}),
    };
    if (!isFormData) {
      headers["Content-Type"] =
        "application/json";
    }
    const response =
      await fetch(
        url,
        {
          ...options,
          headers,
        }
      );
    let data = null;
    try {
      data =
        await response.json();
    } catch {
      data = null;
    }
    if (
      response.status === 401
    ) {
      localStorage.removeItem(
        "access_token"
      );
      localStorage.removeItem(
        "user"
      );
      navigate(
        "/login",
        {
          replace: true,
        }
      );
      throw new Error(
        data?.detail ||
          "Your session has expired."
      );
    }
    if (!response.ok) {
      throw new Error(
        data?.detail ||
          data?.message ||
          `Request failed (${response.status})`
      );
    }
    return data;
  };
  // =======================================================
  // LOAD USER
  // =======================================================
  const loadCurrentUser =
    async () => {
      try {
        const data =
          await authFetch(
            `${API_URL}/auth/me`
          );
        setUser(data);
        localStorage.setItem(
          "user",
          JSON.stringify(data)
        );
      } catch (err) {
        console.error(
          "User loading error:",
          err
        );
      }
    };
  // =======================================================
  // PROMPT LIBRARY
  // =======================================================
  const loadPromptLibrary = async () => {
    if (!getToken()) return;
    setPromptLibraryLoading(true);
    try {
      const data = await authFetch(`${API_URL}/prompts`);
      setPromptLibrary(Array.isArray(data?.prompts) ? data.prompts : []);
    } catch (err) {
      setError(err.message || "Unable to load prompt library.");
    } finally {
      setPromptLibraryLoading(false);
    }
  };

  const openPromptLibrary = () => {
    setShowPromptLibrary(true);
    setSidebarOpen(false);
    setShowTools(false);
    setShowModels(false);
    loadPromptLibrary();
  };

  const openPromptEditor = (item = null) => {
    setPromptEditor(item || { mode: "create" });
    setPromptEditorTitle(item?.title || "");
    setPromptEditorText(item?.prompt || "");
    setPromptEditorCategory(item?.category || "General");
  };

  const closePromptEditor = () => {
    setPromptEditor(null);
    setPromptEditorTitle("");
    setPromptEditorText("");
    setPromptEditorCategory("General");
  };

  const savePromptLibraryItem = async () => {
    const title = promptEditorTitle.trim();
    const savedPrompt = promptEditorText.trim();
    if (!title || !savedPrompt) {
      setError("Prompt title and prompt text are required.");
      return;
    }

    setPromptSaving(true);
    try {
      const editing = Boolean(promptEditor?.id);
      await authFetch(
        editing ? `${API_URL}/prompts/${promptEditor.id}` : `${API_URL}/prompts`,
        {
          method: editing ? "PATCH" : "POST",
          body: JSON.stringify({
            title,
            prompt: savedPrompt,
            category: promptEditorCategory.trim() || "General",
          }),
        }
      );
      closePromptEditor();
      await loadPromptLibrary();
    } catch (err) {
      setError(err.message || "Unable to save prompt.");
    } finally {
      setPromptSaving(false);
    }
  };

  const deletePromptLibraryItem = async (promptId) => {
    if (!window.confirm("Delete this saved prompt?")) return;
    try {
      await authFetch(`${API_URL}/prompts/${promptId}`, { method: "DELETE" });
      setPromptLibrary((items) => items.filter((item) => item.id !== promptId));
    } catch (err) {
      setError(err.message || "Unable to delete prompt.");
    }
  };

  const togglePromptFavorite = async (item) => {
    try {
      const data = await authFetch(`${API_URL}/prompts/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ favorite: !item.favorite }),
      });
      setPromptLibrary((items) =>
        items.map((entry) => (entry.id === item.id ? data.prompt : entry))
      );
    } catch (err) {
      setError(err.message || "Unable to update favorite.");
    }
  };

  const useLibraryPrompt = (item) => {
    setPrompt(item.prompt || "");
    setShowPromptLibrary(false);
    setSidebarOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const enhanceCurrentPrompt = async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || loading || uploading || enhancingPrompt) return;

    setEnhancingPrompt(true);
    setEnhancedPrompt("");
    setShowEnhancedPrompt(true);
    setError("");

    try {
      const data = await authFetch(`${API_URL}/prompt-enhance`, {
        method: "POST",
        body: JSON.stringify({ prompt: cleanPrompt }),
      });
      setEnhancedPrompt(data?.enhanced_prompt || "");
    } catch (err) {
      setShowEnhancedPrompt(false);
      setError(err.message || "Unable to enhance prompt.");
    } finally {
      setEnhancingPrompt(false);
    }
  };

  const useEnhancedPrompt = () => {
    if (!enhancedPrompt.trim()) return;
    setPrompt(enhancedPrompt.trim());
    setShowEnhancedPrompt(false);
    window.setTimeout(() => textareaRef.current?.focus(), 80);
  };

  // =======================================================
  // LOAD HISTORY
  // =======================================================
  const loadHistory =
    async () => {
      if (!getToken()) {
        return;
      }
      setHistoryLoading(true);
      try {
        const data =
          await authFetch(
            `${API_URL}/history`
          );
        setHistory(
          Array.isArray(
            data?.history
          )
            ? data.history
            : []
        );
      } catch (err) {
        console.error(
          "History loading error:",
          err
        );
      } finally {
        setHistoryLoading(false);
      }
    };
  // =======================================================
  // LOAD IMAGE RECENTS
  // =======================================================
  const loadImageRecents =
    async () => {
      if (!getToken()) {
        return;
      }
      setImageRecentsLoading(true);
      try {
        const data =
          await authFetch(
            `${API_URL}/image-history?limit=4&skip=0`
          );
        setImageRecents(
          Array.isArray(data?.images)
            ? data.images
            : []
        );
      } catch (err) {
        console.error(
          "Image recents loading error:",
          err
        );
      } finally {
        setImageRecentsLoading(false);
      }
    };
  // =======================================================
  // INITIAL LOAD
  // =======================================================
  useEffect(() => {
    loadCurrentUser();
    loadHistory();
    loadImageRecents();
    loadPromptLibrary();
  }, []);
  // =======================================================
  // AUTO SCROLL
  // =======================================================
  useEffect(() => {
    messagesEndRef.current
      ?.scrollIntoView({
        behavior: "smooth",
      });
  }, [messages, loading]);
  // =======================================================
  // TEXTAREA HEIGHT
  // =======================================================
  useEffect(() => {
    const textarea =
      textareaRef.current;
    if (!textarea) {
      return;
    }
    textarea.style.height =
      "auto";
    textarea.style.height =
      `${Math.min(
        textarea.scrollHeight,
        180
      )}px`;
  }, [prompt]);
  // =======================================================
  // CLEAN PREVIEW ON UNMOUNT
  // =======================================================
  useEffect(() => {
    return () => {
      if (
        attachment?.preview
      ) {
        URL.revokeObjectURL(
          attachment.preview
        );
      }
    };
  }, [attachment]);
  // =======================================================
  // NEW CHAT
  // =======================================================
  const startNewChat = () => {
    setSidebarOpen(false);
    setHistoryQuery("");
    setMessages([]);
    setPrompt("");
    setError("");
    setSelectedModel(
      "compare"
    );
    setWebSearchEnabled(false);
    setShowOtherResponses(
      {}
    );
    setShowModels(false);
    setShowTools(false);
    setShowProfile(false);
    if (
      attachment?.preview
    ) {
      URL.revokeObjectURL(
        attachment.preview
      );
    }
    setAttachment(null);
    setUploadProgress("");
    setUploadError("");
    setTimeout(() => {
      textareaRef.current
        ?.focus();
    }, 100);
  };
  // =======================================================
  // LOGOUT
  // =======================================================
  const logout = () => {
    localStorage.removeItem(
      "access_token"
    );
    localStorage.removeItem(
      "user"
    );
    navigate(
      "/login",
      {
        replace: true,
      }
    );
  };
  // =======================================================
  // UPLOAD ATTACHMENT
  // =======================================================
  const uploadAttachment =
    async (selectedFile) => {
      if (!selectedFile) {
        return;
      }
      const maxSize =
        10 * 1024 * 1024;
      if (
        selectedFile.size >
        maxSize
      ) {
        setUploadError(
          "Maximum file size is 10 MB."
        );
        return;
      }
      setUploadError("");
      setUploading(true);
      setUploadProgress(
        "Uploading..."
      );
      try {
        const formData =
          new FormData();
        formData.append(
          "file",
          selectedFile
        );
        const data =
          await authFetch(
            `${API_URL}/upload`,
            {
              method: "POST",
              body: formData,
            }
          );
        if (!data?.file) {
          throw new Error(
            "Upload completed but no file information was returned."
          );
        }
        // Remove old preview
        if (
          attachment?.preview
        ) {
          URL.revokeObjectURL(
            attachment.preview
          );
        }
        const preview =
          data.file.type ===
          "image"
            ? URL.createObjectURL(
                selectedFile
              )
            : null;
        setAttachment({
          id:
            data.file.id,
          name:
            data.file.name,
          type:
            data.file.type,
          contentType:
            data.file
              .content_type,
          extension:
            data.file
              .extension,
          size:
            data.file.size,
          formattedSize:
            data.file
              .formatted_size,
          preview,
          localFile:
            selectedFile,
        });
        setUploadProgress(
          "Upload complete"
        );
        setShowTools(false);
      } catch (err) {
        console.error(
          "Upload error:",
          err
        );
        setUploadError(
          err.message ||
            "Unable to upload file."
        );
        setUploadProgress(
          ""
        );
      } finally {
        setUploading(false);
      }
    };
  // =======================================================
  // SELECT FILE
  // =======================================================
  const handleFileSelect = (
    event
  ) => {
    const selectedFile =
      event.target
        .files?.[0];
    if (selectedFile) {
      uploadAttachment(
        selectedFile
      );
    }
    event.target.value = "";
  };
  // =======================================================
  // SELECT IMAGE
  // =======================================================
  const handleImageSelect = (
    event
  ) => {
    const selectedFile =
      event.target
        .files?.[0];
    if (selectedFile) {
      uploadAttachment(
        selectedFile
      );
    }
    event.target.value = "";
  };
  // =======================================================
  // REMOVE ATTACHMENT
  // =======================================================
  const removeAttachment =
    async () => {
      if (!attachment) {
        return;
      }
      if (
        attachment.preview
      ) {
        URL.revokeObjectURL(
          attachment.preview
        );
      }
      const fileId =
        attachment.id;
      setAttachment(null);
      setUploadProgress("");
      setUploadError("");
      try {
        await authFetch(
          `${API_URL}/uploads/${fileId}`,
          {
            method: "DELETE",
          }
        );
      } catch (err) {
        console.error(
          "Unable to delete file:",
          err
        );
      }
    };
  // =======================================================
  // SEND MESSAGE
  // =======================================================
  const sendMessage =
    async () => {
      const cleanPrompt =
        prompt.trim();
      if (
        !cleanPrompt ||
        loading ||
        uploading
      ) {
        return;
      }
      setError("");
      const currentAttachment =
        attachment;
      const currentWebSearch =
        webSearchEnabled;
      const userMessage = {
        id:
          `user-${Date.now()}`,
        role: "user",
        content:
          cleanPrompt,
        webSearch:
          currentWebSearch,
        attachment:
          currentAttachment
            ? {
                id:
                  currentAttachment.id,
                name:
                  currentAttachment.name,
                type:
                  currentAttachment.type,
                formattedSize:
                  currentAttachment
                    .formattedSize,
                preview:
                  currentAttachment.preview,
              }
            : null,
      };
      setMessages(
        (previous) => [
          ...previous,
          userMessage,
        ]
      );
      setPrompt("");
      setAttachment(null);
      setUploadProgress("");
      setUploadError("");
      setLoading(true);
      setShowModels(false);
      setShowTools(false);
      try {
        // ===============================================
        // COMPARE ALL
        // ===============================================
        if (
          selectedModel ===
          "compare"
        ) {
          const data =
            await authFetch(
              `${API_URL}/compare`,
              {
                method:
                  "POST",
                body:
                  JSON.stringify({
                    prompt:
                      cleanPrompt,
                    mode:
                      "Fast Compare",
                    web_search:
                      currentWebSearch,
                    // Ready for Step 7 backend
                    file_id:
                      currentAttachment
                        ?.id ||
                      null,
                  }),
              }
            );
          // -------------------------------------------------
          // SAVE LATEST VISUAL AI REPORT
          // -------------------------------------------------
          const reportData = {
            ...data,
            prompt:
              data?.prompt ||
              cleanPrompt,
          };
          try {
            localStorage.setItem(
              "latest_ai_report",
              JSON.stringify(
                reportData
              )
            );
          } catch (storageError) {
            console.error(
              "Unable to save latest AI report:",
              storageError
            );
          }
          setMessages(
            (previous) => [
              ...previous,
              {
                id:
                  `compare-${Date.now()}`,
                role:
                  "assistant",
                type:
                  "comparison",
                data:
                  reportData,
              },
            ]
          );
        }
        // ===============================================
        // SINGLE MODEL
        // ===============================================
        else {
          const data =
            await authFetch(
              `${API_URL}/chat`,
              {
                method:
                  "POST",
                body:
                  JSON.stringify({
                    prompt:
                      cleanPrompt,
                    model:
                      selectedModel,
                    web_search:
                      currentWebSearch,
                    // Ready for Step 7 backend
                    file_id:
                      currentAttachment
                        ?.id ||
                      null,
                  }),
              }
            );
          setMessages(
            (previous) => [
              ...previous,
              {
                id:
                  `single-${Date.now()}`,
                role:
                  "assistant",
                type:
                  "single",
                data,
              },
            ]
          );
        }
        loadHistory();
      } catch (err) {
        console.error(
          "AI request error:",
          err
        );
        const message =
          err.message ||
          "Unable to complete the request.";
        setError(message);
        setMessages(
          (previous) => [
            ...previous,
            {
              id:
                `error-${Date.now()}`,
              role:
                "assistant",
              type:
                "error",
              content:
                message,
            },
          ]
        );
      } finally {
        setLoading(false);
      }
    };
  // =======================================================
  // VOICE INPUT
  // =======================================================
  const handleVoiceTranscript = (
    spokenText
  ) => {
    const cleanText =
      spokenText?.trim();
    if (!cleanText) {
      return;
    }
    setPrompt(
      (currentPrompt) => {
        const current =
          currentPrompt.trim();
        if (!current) {
          return cleanText;
        }
        return `${current} ${cleanText}`;
      }
    );
    window.setTimeout(() => {
      textareaRef.current
        ?.focus();
    }, 50);
  };
  // =======================================================
  // ENTER
  // =======================================================
  const handleKeyDown = (
    event
  ) => {
    if (
      event.key ===
        "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  };
  // =======================================================
  // OPEN HISTORY
  // =======================================================
  const openHistoryItem =
    async (historyId) => {
      setError("");
      try {
        const data =
          await authFetch(
            `${API_URL}/history/${historyId}`
          );
        const restored = [];
        if (data.prompt) {
          restored.push({
            id:
              `history-user-${historyId}`,
            role: "user",
            content:
              data.prompt,
          });
        }
        if (
          data.interaction_type ===
          "single"
        ) {
          restored.push({
            id:
              `history-ai-${historyId}`,
            role:
              "assistant",
            type:
              "single",
            data: {
              prompt:
                data.prompt,
              interaction_type:
                "single",
              requested_model:
                data.requested_model,
              selected_model:
                data.selected_model,
              routing:
                data.routing,
              fallback_used:
                data.fallback_used,
              actual_model:
                data.actual_model,
              provider:
                data.provider,
              primary_error:
                data.primary_error,
              model:
                data.model,
              response:
                data.response,
              response_time:
                data.response_time,
              status:
                data.status,
              error:
                data.error,
              web_search:
                data.web_search,
              sources:
                data.sources,
            },
          });
          if (
            data.requested_model ||
            data.selected_model
          ) {
            setSelectedModel(
              data.requested_model ||
                data.selected_model
            );
          }
        } else {
          restored.push({
            id:
              `history-ai-${historyId}`,
            role:
              "assistant",
            type:
              "comparison",
            data,
          });
          setSelectedModel(
            "compare"
          );
        }
        setMessages(
          restored
        );
      } catch (err) {
        setError(
          err.message ||
            "Unable to open history."
        );
      }
    };
  // =======================================================
  // DELETE HISTORY
  // =======================================================
  const deleteHistory =
    async (
      event,
      historyId
    ) => {
      event.stopPropagation();
      try {
        await authFetch(
          `${API_URL}/history/${historyId}`,
          {
            method:
              "DELETE",
          }
        );
        setHistory(
          (previous) =>
            previous.filter(
              (item) =>
                item.id !==
                historyId
            )
        );
      } catch (err) {
        setError(
          err.message ||
            "Unable to delete history."
        );
      }
    };
  // =======================================================
  // BEST RESPONSE
  // =======================================================
  const getBestResponse = (
    data
  ) => {
    if (!data) {
      return null;
    }
    const best =
      data.best_response;
    if (
      best?.result ===
        "Winner" &&
      best?.response
    ) {
      return {
        model:
          best.model,
        response:
          best.response,
        response_time:
          best.response_time,
        word_count:
          best.word_count,
        overall_score:
          best.overall_score,
        scores:
          best.scores,
      };
    }
    if (
      best?.result ===
        "Tie" &&
      Array.isArray(
        best.models
      )
    ) {
      const firstModel =
        best.models[0];
      return (
        data.responses?.find(
          (response) =>
            response.model ===
              firstModel &&
            response.status ===
              "success"
        ) || null
      );
    }
    return (
      data.responses?.find(
        (response) =>
          response.status ===
          "success"
      ) || null
    );
  };
  // =======================================================
  // OTHER RESPONSES
  // =======================================================
  const getOtherResponses = (
    data,
    best
  ) => {
    if (
      !Array.isArray(
        data?.responses
      )
    ) {
      return [];
    }
    let bestRemoved =
      false;
    return data.responses.filter(
      (response) => {
        if (
          !bestRemoved &&
          best &&
          response.model ===
            best.model &&
          response.response ===
            best.response
        ) {
          bestRemoved =
            true;
          return false;
        }
        return true;
      }
    );
  };
  // =======================================================
  // OPEN VISUAL AI REPORT
  // =======================================================
  const openAIReport = () => {
    let report = null;
    try {
      const savedReport =
        localStorage.getItem(
          "latest_ai_report"
        );
      if (savedReport) {
        report =
          JSON.parse(
            savedReport
          );
      }
    } catch (err) {
      console.error(
        "Unable to read latest AI report:",
        err
      );
    }
    // Fallback to the latest comparison already visible
    // in the current workspace.
    if (!report) {
      const latestComparison =
        [...messages]
          .reverse()
          .find(
            (message) =>
              message.type ===
                "comparison" &&
              message.data
          );
      report =
        latestComparison?.data ||
        null;
    }
    navigate(
      "/ai-report",
      {
        state: {
          report,
        },
      }
    );
  };
  // =======================================================
  // SHARE
  // =======================================================
  const shareConversation =
    async () => {
      if (
        messages.length === 0
      ) {
        setError(
          "There is no conversation to share."
        );
        return;
      }
      const content =
        messages
          .map(
            (message) => {
              if (
                message.role ===
                "user"
              ) {
                return (
                  `You:\n${message.content}`
                );
              }
              if (
                message.type ===
                "single"
              ) {
                return `${
                  message.data
                    ?.model ||
                  "AI"
                }:\n${
                  message.data
                    ?.response ||
                  ""
                }`;
              }
              if (
                message.type ===
                "comparison"
              ) {
                const best =
                  getBestResponse(
                    message.data
                  );
                return (
                  `Best Response - ${
                    best?.model ||
                    "AI"
                  }:\n${
                    best?.response ||
                    ""
                  }`
                );
              }
              return "";
            }
          )
          .filter(Boolean)
          .join("\n\n");
      try {
        if (
          navigator.share
        ) {
          await navigator.share({
            title:
              "Multi AI Workspace",
            text: content,
          });
        } else {
          await navigator
            .clipboard
            .writeText(
              content
            );
          alert(
            "Conversation copied to clipboard."
          );
        }
      } catch (err) {
        if (
          err?.name !==
          "AbortError"
        ) {
          setError(
            "Unable to share conversation."
          );
        }
      }
    };
  // =======================================================
  // WEB SEARCH SOURCES
  // =======================================================
  const renderSources = (data) => {
    const sources = Array.isArray(data?.sources)
      ? data.sources
      : Array.isArray(data?.web_search?.results)
        ? data.web_search.results
        : [];
    if (!sources.length) return null;
    return (
      <div
        className="web-search-sources"
        style={{
          marginTop: "16px",
          paddingTop: "14px",
          borderTop: "1px solid rgba(127,127,127,0.22)",
        }}
      >
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "10px",
          fontWeight: 700,
          fontSize: "14px",
        }}>
          <span>🌐</span>
          <span>Sources</span>
          <span style={{ opacity: 0.6, fontWeight: 500, fontSize: "12px" }}>
            {sources.length}
          </span>
        </div>
        <div style={{ display: "grid", gap: "8px" }}>
          {sources.map((source, index) => {
            const url = source?.url || "";
            const title =
              source?.title ||
              source?.domain ||
              `Source ${index + 1}`;
            let domain = source?.domain || "";
            if (!domain && url) {
              try {
                domain = new URL(url).hostname.replace(/^www\./, "");
              } catch {
                domain = "";
              }
            }
            return (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "block",
                  padding: "10px 12px",
                  border: "1px solid rgba(127,127,127,0.18)",
                  borderRadius: "10px",
                  textDecoration: "none",
                  color: "inherit",
                  background: "rgba(127,127,127,0.05)",
                }}
              >
                <div style={{ fontWeight: 600, fontSize: "13px", lineHeight: 1.35 }}>
                  {index + 1}. {title}
                </div>
                {domain && (
                  <div style={{ marginTop: "3px", opacity: 0.65, fontSize: "12px" }}>
                    {domain}
                  </div>
                )}
                {source?.snippet && (
                  <div style={{
                    marginTop: "6px",
                    opacity: 0.78,
                    fontSize: "12px",
                    lineHeight: 1.45,
                  }}>
                    {source.snippet}
                  </div>
                )}
              </a>
            );
          })}
        </div>
      </div>
    );
  };
  // =======================================================
  // RENDER COMPARISON
  // =======================================================
  const renderComparison = (
    message
  ) => {
    const data =
      message.data || {};
    const best =
      getBestResponse(data);
    const others =
      getOtherResponses(
        data,
        best
      );
    const expanded =
      showOtherResponses[
        message.id
      ] !== false;
    if (!best) {
      return (
        <div className="assistant-card error-card">
          <div className="assistant-title">
            Comparison unavailable
          </div>
          <p>
            No AI model returned
            a successful response.
          </p>
          {data.responses?.map(
            (item, index) => (
              <div
                className="failed-model"
                key={`${item.model}-${index}`}
              >
                <strong>
                  {item.model}
                </strong>
                <span>
                  {item.error ||
                    "Model unavailable"}
                </span>
              </div>
            )
          )}
        </div>
      );
    }
    return (
      <div className="comparison-wrapper">
        <div className="best-card">
          <div className="best-header">
            <div>
              <span className="winner-label">
                ✦ TOP-RANKED RESPONSE
              </span>
              <h2>
                {best.model}
              </h2>
            </div>
            <div className="best-meta">
              {best.overall_score !=
                null && (
                <span className="score-pill">
                  Score{" "}
                  {Number(
                    best.overall_score
                  ).toFixed(2)}
                </span>
              )}
              {best.response_time !=
                null && (
                <span>
                  {
                    best.response_time
                  }{" "}
                  sec
                </span>
              )}
            </div>
          </div>
          <div className="response-text markdown-response">
             <CitationText
                content={best.response}
                sources={
                  Array.isArray(data?.sources)
                    ? data.sources
                    : data?.web_search?.results || []
                }
              />
           </div>
          <div className="response-actions response-export-actions">
            <ResponseActions
              content={best.response}
              modelName={best.model || "AI"}
              prompt={data.prompt || ""}
            />
          </div>
          {renderSources(data)}
        </div>
        {others.length > 0 && (
          <div className="other-responses">
            <button
              className="other-toggle"
              onClick={() =>
                setShowOtherResponses(
                  (previous) => ({
                    ...previous,
                    [message.id]:
                      !expanded,
                  })
                )
              }
            >
              <span>
                {expanded
                  ? "⌃"
                  : "⌄"}
              </span>
              {expanded
                ? "Hide other AI responses"
                : `View other AI responses (${others.length})`}
            </button>
            {expanded && (
              <div className="other-list" aria-label="Other model responses">
                {others.map(
                  (
                    response,
                    index
                  ) => (
                    <div
                      className="model-result-card"
                      key={`${response.model}-${index}`}
                    >
                      <div className="model-result-header">
                        <div>
                          <span className="rank-label">
                            {response.rank
                              ? `#${response.rank}`
                              : "AI"}
                          </span>
                          <h3>
                            {
                              response.model
                            }
                          </h3>
                        </div>
                        {response.status ===
                        "success" ? (
                          <div className="model-stats">
                            {response.overall_score !=
                              null && (
                              <span>
                                Score{" "}
                                {Number(
                                  response.overall_score
                                ).toFixed(
                                  2
                                )}
                              </span>
                            )}
                            {response.response_time !=
                              null && (
                              <span>
                                {
                                  response.response_time
                                }{" "}
                                sec
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="unavailable-pill">
                            {response.status ===
                            "rate_limited"
                              ? "Rate Limited"
                              : "Unavailable"}
                          </span>
                        )}
                      </div>
                      {response.status ===
                      "success" ? (
                        <>
                          <div className="response-text secondary-response markdown-response">
                            <CitationText
                              content={response.response}
                              sources={
                                Array.isArray(data?.sources)
                                  ? data.sources
                                  : data?.web_search?.results || []
                              }
                            />
                          </div>
                          <div className="response-actions response-export-actions">
                            <ResponseActions
                              content={response.response}
                              modelName={response.model || "AI"}
                              prompt={data.prompt || ""}
                            />
                          </div>
          {renderSources(data)}
                        </>
                      ) : (
                        <div className="model-error">
                          {response.error ||
                            "This model is currently unavailable."}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}
        <div className="comparison-summary">
          <span>
            {data.models_compared ??
              0}{" "}
            /{" "}
            {data.models_requested ??
              4}{" "}
            models compared
          </span>
          <span>
            {data.evaluation_method ||
              "Lightweight Local Evaluation"}
          </span>
        </div>
      </div>
    );
  };
  // =======================================================
  // SINGLE RESPONSE
  // =======================================================
  const renderSingleResponse = (
    message
  ) => {
    const data =
      message.data || {};
    if (
      data.status &&
      data.status !==
        "success"
    ) {
      return (
        <div className="assistant-card error-card">
          <div className="assistant-title">
            {data.model ||
              "Selected AI"}
          </div>
          <div className="model-error">
            {data.error ||
              "The selected model is unavailable."}
          </div>
        </div>
      );
    }
    return (
      <div className="assistant-card">
        <div className="single-model-heading">
          <div className="model-avatar">
            {(data.model ||
              "AI")
              .charAt(0)
              .toUpperCase()}
          </div>
          <div>
            <strong>
              {data.model ||
                "AI Assistant"}
            </strong>
            <div className="small-meta">
              {data.requested_model === "auto" &&
                data.routing?.task && (
                  <span>
                    ⚡ Auto Select · {data.routing.task}
                  </span>
                )}
              {data.actual_model && (
                <span>
                  {data.requested_model === "auto"
                    ? " · "
                    : ""}
                  Model: {data.actual_model}
                </span>
              )}
              {data.provider && (
                <span>
                  {" · "}Provider: {data.provider}
                </span>
              )}
              {data.response_time != null && (
                <span>
                  {" · "}{data.response_time} sec
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="response-text markdown-response">
           <CitationText
             content={data.response || "No response returned."}
             sources={
               Array.isArray(data?.sources)
                 ? data.sources
                 : data?.web_search?.results || []
             }
           />
         </div>
        {data.response && (
          <>
            <div className="response-actions response-export-actions">
              <ResponseActions
                content={data.response}
                modelName={data.model || data.selected_model || "AI"}
                prompt={data.prompt || ""}
              />
            </div>
            {renderSources(data)}
          </>
        )}
      </div>
    );
  };
  // =======================================================
  // USER INITIAL
  // =======================================================
  const userInitial =
    user?.name
      ?.charAt(0)
      ?.toUpperCase() ||
    "U";
  // =======================================================
  // HELP CENTER
  // =======================================================
  const openHelp = () => {
    setShowHelpMenu(true);
    setHelpPage(null);
    setShowProfile(false);
    setSidebarOpen(false);
  };

  const HELP_PAGES = {
    center: {
      title: "Help Center",
      content: [
        ["Compare AI models", "Choose Compare All to send one prompt to multiple AI models and view the top-ranked response."],
        ["Prompt Library", "Save reusable prompts, organize them by category, favorite them, edit them, and insert them into the composer."],
        ["Prompt Enhancer", "Write a prompt and select Enhance to improve its clarity and structure before sending."],
        ["Web Search", "Enable Search when you want the AI response to use current web information and show sources."],
        ["Files & images", "Use the attachment tools to upload supported files or images for analysis."],
        ["Image Creator", "Open Image Creator from the sidebar to generate images from a text description."],
      ],
    },
    privacy: {
      title: "Privacy Center",
      content: [
        ["Account data", "Your signed-in account is used to keep your workspace and user-specific features separate."],
        ["Conversation history", "Conversation history may be stored by the application so you can reopen previous chats."],
        ["Uploads", "Only upload files you are comfortable processing through the application and its configured AI services."],
        ["Web Search", "When Search is enabled, your query may be sent to the configured web-search service."],
      ],
    },
    releases: {
      title: "Release Notes",
      content: [
        ["Latest workspace", "Multiple workspace layouts: Classic, Modern, Minimal, Professional, and Dashboard."],
        ["Prompt tools", "Added Prompt Library and Prompt Enhancer."],
        ["AI tools", "Includes multi-model comparison, web search, file analysis, image generation, history, and visual comparison reports."],
      ],
    },
    shortcuts: {
      title: "Keyboard Shortcuts",
      content: [
        ["Enter", "Send the current prompt."],
        ["Shift + Enter", "Insert a new line in the prompt."],
        ["Escape", "Close open workspace menus."],
      ],
    },
    about: {
      title: "About Multi AI Comparator",
      content: [
        ["Multi AI Comparator", "A workspace for comparing multiple AI responses and using individual AI models from one interface."],
        ["Workspace", "Includes comparison, prompt tools, search, uploads, image tools, history, and configurable layouts."],
      ],
    },
    report: {
      title: "Report a Problem",
      content: [
        ["Before reporting", "Copy the error message, note what you were doing, and include the browser or device when relevant."],
        ["Troubleshooting", "Refresh the page, sign in again if the session expired, and retry the failed action."],
        ["Developer details", "For technical errors, open the browser developer console and capture the first red error message."],
      ],
    },
  };

  // =======================================================
  // UI
  // =======================================================
  return (
    <div className={`app-shell workspace-v2 layout-${workspaceLayout} ${sidebarOpen ? "sidebar-open" : ""}`}>
      <style>{`
        /* =====================================================
           USER UI LAYOUT MODULE
           Classic / Modern / Minimal / Professional / Dashboard
        ===================================================== */
        .layout-switcher { position: relative; }
        .layout-switcher-button {
          display:flex; align-items:center; gap:8px; min-height:40px;
          padding:0 13px; border:1px solid rgba(127,127,127,.22);
          border-radius:12px; background:var(--surface, #fff); color:inherit;
          cursor:pointer; font:inherit; font-size:13px; font-weight:700;
          transition:.2s ease;
        }
        .layout-switcher-button:hover { transform:translateY(-1px); background:rgba(127,127,127,.07); }
        .layout-switcher-menu {
          position:absolute; right:0; top:calc(100% + 10px); z-index:100;
          width:270px; padding:8px; border:1px solid rgba(127,127,127,.18);
          border-radius:16px; background:var(--surface, #fff);
          box-shadow:0 20px 55px rgba(0,0,0,.16);
        }
        .layout-switcher-menu button {
          width:100%; display:grid; grid-template-columns:1fr auto;
          gap:2px 12px; border:0; border-radius:11px; background:transparent;
          color:inherit; padding:11px 12px; cursor:pointer; font:inherit; text-align:left;
        }
        .layout-switcher-menu button:hover,
        .layout-switcher-menu button.active { background:rgba(127,127,127,.09); }
        .layout-switcher-menu button > span:first-child { font-weight:750; }
        .layout-switcher-menu .layout-description {
          grid-column:1; font-size:11px; opacity:.58; margin-top:2px;
        }
        .layout-switcher-menu small { grid-column:2; grid-row:1 / span 2; align-self:center; }
        .topbar-actions { display:flex; align-items:center; gap:8px; }

        /* ---------------- CLASSIC ---------------- */
        .layout-classic .main-area,
        .layout-classic .sidebar,
        .layout-classic .topbar,
        .layout-classic .composer-wrapper { transition:.25s ease; }

        /* ---------------- MODERN ---------------- */
        .layout-modern {
          background:
            radial-gradient(circle at 18% 8%, rgba(99,102,241,.11), transparent 30%),
            radial-gradient(circle at 88% 18%, rgba(14,165,233,.09), transparent 26%),
            var(--background, #f8fafc);
          padding:14px;
          gap:14px;
        }
        .layout-modern .sidebar {
          margin:0; height:calc(100vh - 28px); border-radius:22px;
          border:1px solid rgba(127,127,127,.16);
          box-shadow:0 18px 50px rgba(15,23,42,.08);
          overflow:hidden;
        }
        .layout-modern .main-area {
          min-height:calc(100vh - 28px); border-radius:22px;
          border:1px solid rgba(127,127,127,.13);
          background:rgba(255,255,255,.76);
          backdrop-filter:blur(18px); overflow:hidden;
          box-shadow:0 18px 50px rgba(15,23,42,.06);
        }
        .layout-modern .topbar {
          margin:12px 14px 0; border-radius:16px;
          border:1px solid rgba(127,127,127,.12);
          background:rgba(255,255,255,.72); backdrop-filter:blur(16px);
        }
        .layout-modern .welcome h2 { font-size:clamp(42px,5vw,68px); letter-spacing:-.045em; }
        .layout-modern .suggestion-card,
        .layout-modern .best-card,
        .layout-modern .assistant-card,
        .layout-modern .model-result-card {
          border-radius:20px !important; box-shadow:0 12px 32px rgba(15,23,42,.06);
        }
        .layout-modern .composer {
          border-radius:22px !important; box-shadow:0 16px 42px rgba(15,23,42,.10);
        }

        /* ---------------- MINIMAL ---------------- */
        .layout-minimal .sidebar { display:none; }
        .layout-minimal .main-area { margin-left:0 !important; width:100% !important; }
        .layout-minimal .topbar {
          max-width:920px; width:calc(100% - 36px); margin:0 auto;
          background:transparent; border-bottom:0; padding-top:18px;
        }
        .layout-minimal .workspace-header-title p,
        .layout-minimal .share-button { display:none; }
        .layout-minimal .chat-area,
        .layout-minimal .composer-wrapper {
          max-width:820px; margin-left:auto; margin-right:auto; width:100%;
        }
        .layout-minimal .welcome { padding-top:9vh; }
        .layout-minimal .welcome-eyebrow { opacity:.65; }
        .layout-minimal .welcome h2 { font-size:clamp(44px,6vw,72px); letter-spacing:-.05em; }
        .layout-minimal .suggestion-grid { grid-template-columns:1fr 1fr; }
        .layout-minimal .assistant-card,
        .layout-minimal .best-card,
        .layout-minimal .model-result-card {
          border:0 !important; box-shadow:none !important; background:transparent !important;
          padding-left:0 !important; padding-right:0 !important;
        }
        .layout-minimal .composer { border-radius:18px !important; }
        .layout-minimal .mobile-nav-toggle { display:none !important; }

        /* ---------------- PROFESSIONAL ---------------- */
        .layout-professional {
          --professional-line: rgba(100,116,139,.18);
          background:#f4f6f8;
        }
        .layout-professional .sidebar {
          border-radius:0; box-shadow:none; border-right:1px solid var(--professional-line);
        }
        .layout-professional .brand-icon,
        .layout-professional .model-avatar { border-radius:8px !important; }
        .layout-professional .new-chat-button,
        .layout-professional .layout-switcher-button,
        .layout-professional .share-button,
        .layout-professional .model-selector,
        .layout-professional .tool-button,
        .layout-professional .web-search-toggle { border-radius:7px !important; }
        .layout-professional .topbar {
          min-height:64px; border-bottom:1px solid var(--professional-line);
          box-shadow:none; background:#fff;
        }
        .layout-professional .workspace-header-title h1 { font-size:18px; }
        .layout-professional .workspace-header-title p { font-size:12px; }
        .layout-professional .chat-area { max-width:1180px; }
        .layout-professional .welcome { padding-top:42px; }
        .layout-professional .welcome h2 { font-size:42px; }
        .layout-professional .suggestion-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
        .layout-professional .suggestion-card,
        .layout-professional .assistant-card,
        .layout-professional .best-card,
        .layout-professional .model-result-card {
          border-radius:8px !important; box-shadow:none !important;
        }
        .layout-professional .other-list {
          display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px;
        }
        .layout-professional .composer { border-radius:9px !important; box-shadow:none !important; }

        /* ---------------- DASHBOARD ---------------- */
        .layout-dashboard {
          background:#f6f7fb;
          display:grid !important;
          grid-template-columns:250px minmax(0,1fr);
        }
        .layout-dashboard .sidebar {
          position:sticky; top:0; height:100vh; width:250px;
          border-right:1px solid rgba(127,127,127,.15);
        }
        .layout-dashboard .main-area {
          margin-left:0 !important; width:auto !important; min-width:0;
        }
        .layout-dashboard .topbar {
          margin:14px 18px; border:1px solid rgba(127,127,127,.14);
          border-radius:14px; background:#fff; box-shadow:0 8px 24px rgba(15,23,42,.04);
        }
        .layout-dashboard .chat-area { max-width:1320px; padding-left:28px; padding-right:28px; }
        .layout-dashboard .welcome { text-align:left; align-items:stretch; padding-top:36px; }
        .layout-dashboard .welcome h2 { font-size:46px; max-width:720px; }
        .layout-dashboard .welcome p { max-width:700px; }
        .layout-dashboard .model-quick-picks { justify-content:flex-start; }
        .layout-dashboard .starter-heading { display:flex; justify-content:space-between; align-items:center; }
        .layout-dashboard .suggestion-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
        .layout-dashboard .suggestion-card { min-height:150px; border-radius:16px !important; }
        .layout-dashboard .messages { max-width:1180px; }
        .layout-dashboard .other-list {
          display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px;
        }
        .layout-dashboard .composer-wrapper { max-width:1180px; }


        /* ---------------- HELP CENTER ---------------- */
        .help-sidebar-button { width:100%; display:flex; align-items:center; gap:10px; padding:10px 12px; border:0; border-radius:10px; background:transparent; color:inherit; cursor:pointer; font:inherit; text-align:left; }
        .help-sidebar-button:hover { background:rgba(127,127,127,.09); }
        .help-sidebar-button svg:last-child { margin-left:auto; opacity:.55; }
        .help-overlay { position:fixed; inset:0; z-index:220; background:rgba(15,23,42,.38); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:20px; }
        .help-shell { width:min(900px,96vw); min-height:520px; max-height:88vh; display:grid; grid-template-columns:280px minmax(0,1fr); overflow:hidden; border:1px solid rgba(127,127,127,.18); border-radius:22px; background:var(--surface,#fff); color:inherit; box-shadow:0 28px 90px rgba(0,0,0,.24); }
        .help-nav { padding:18px; border-right:1px solid rgba(127,127,127,.16); }
        .help-nav-title { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
        .help-nav-title h2 { margin:0; font-size:20px; }
        .help-nav button.help-item { width:100%; display:flex; align-items:center; gap:11px; padding:12px; margin:3px 0; border:0; border-radius:11px; background:transparent; color:inherit; cursor:pointer; font:inherit; text-align:left; }
        .help-nav button.help-item:hover,.help-nav button.help-item.active { background:rgba(127,127,127,.09); }
        .help-nav .help-divider { height:1px; background:rgba(127,127,127,.16); margin:12px 4px; }
        .help-content { padding:30px; overflow:auto; }
        .help-content h2 { margin:0 0 7px; font-size:27px; }
        .help-content-intro { margin:0 0 24px; opacity:.62; }
        .help-topic { padding:16px 0; border-bottom:1px solid rgba(127,127,127,.14); }
        .help-topic:last-child { border-bottom:0; }
        .help-topic strong { display:block; margin-bottom:5px; }
        .help-topic p { margin:0; opacity:.72; line-height:1.55; font-size:14px; }
        .help-welcome { height:100%; display:grid; place-items:center; text-align:center; opacity:.72; }
        .help-welcome svg { margin-bottom:12px; }
        @media(max-width:700px){.help-shell{grid-template-columns:1fr;max-height:92vh}.help-nav{border-right:0;border-bottom:1px solid rgba(127,127,127,.16)}.help-content{padding:20px}.help-nav button.help-item{padding:10px}}
        /* ---------------- PROMPT LIBRARY ---------------- */
        .prompt-library-overlay, .prompt-enhancer-overlay {
          position:fixed; inset:0; z-index:180; display:flex; align-items:center;
          justify-content:center; padding:22px; background:rgba(15,23,42,.46);
          backdrop-filter:blur(5px);
        }
        .prompt-library-panel, .prompt-enhancer-panel {
          width:min(980px,96vw); max-height:88vh; overflow:auto; background:var(--surface,#fff);
          color:inherit; border:1px solid rgba(127,127,127,.18); border-radius:20px;
          box-shadow:0 30px 90px rgba(0,0,0,.24); padding:22px;
        }
        .prompt-enhancer-panel { width:min(760px,96vw); }
        .prompt-module-header { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; margin-bottom:18px; }
        .prompt-module-header h2 { margin:0 0 4px; font-size:24px; }
        .prompt-module-header p { margin:0; opacity:.65; font-size:13px; }
        .prompt-module-actions { display:flex; gap:8px; }
        .prompt-primary, .prompt-secondary, .prompt-icon-button, .prompt-enhance-button {
          border:1px solid rgba(127,127,127,.2); border-radius:10px; font:inherit; cursor:pointer;
          color:inherit; background:rgba(127,127,127,.06);
        }
        .prompt-primary { padding:10px 14px; background:#111827; color:#fff; border-color:#111827; font-weight:700; }
        .prompt-secondary { padding:9px 12px; }
        .prompt-icon-button { width:36px; height:36px; display:grid; place-items:center; }
        .prompt-library-toolbar { display:grid; grid-template-columns:minmax(0,1fr) 190px; gap:10px; margin-bottom:16px; }
        .prompt-library-toolbar input, .prompt-library-toolbar select,
        .prompt-editor-form input, .prompt-editor-form select, .prompt-editor-form textarea {
          width:100%; box-sizing:border-box; border:1px solid rgba(127,127,127,.2);
          border-radius:10px; background:transparent; color:inherit; padding:11px 12px; font:inherit;
        }
        .prompt-library-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .prompt-library-card { border:1px solid rgba(127,127,127,.18); border-radius:14px; padding:14px; background:rgba(127,127,127,.035); }
        .prompt-library-card-head { display:flex; justify-content:space-between; gap:10px; }
        .prompt-library-card h3 { margin:0; font-size:16px; }
        .prompt-category { display:inline-block; margin-top:7px; font-size:11px; opacity:.65; }
        .prompt-library-card p { margin:12px 0; font-size:13px; line-height:1.55; opacity:.82; white-space:pre-wrap; }
        .prompt-card-actions { display:flex; flex-wrap:wrap; gap:7px; }
        .prompt-editor-form { display:grid; gap:10px; margin:14px 0 20px; padding:14px; border:1px solid rgba(127,127,127,.16); border-radius:14px; }
        .prompt-editor-form textarea { min-height:150px; resize:vertical; }
        .prompt-editor-actions { display:flex; justify-content:flex-end; gap:8px; }
        .prompt-enhance-button { display:flex; align-items:center; gap:7px; padding:8px 11px; font-weight:700; }
        .prompt-enhance-button:hover { background:rgba(127,127,127,.1); }
        .enhanced-prompt-box { margin:14px 0; padding:14px; border:1px solid rgba(127,127,127,.18); border-radius:12px; white-space:pre-wrap; line-height:1.55; }
        .enhancer-actions { display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; }
        .prompt-empty { padding:32px; text-align:center; opacity:.65; border:1px dashed rgba(127,127,127,.25); border-radius:14px; grid-column:1/-1; }
        @media (max-width:700px) {
          .prompt-library-grid { grid-template-columns:1fr; }
          .prompt-library-toolbar { grid-template-columns:1fr; }
          .prompt-library-panel, .prompt-enhancer-panel { padding:16px; border-radius:16px; }
        }

        @media (max-width: 1100px) {
          .layout-professional .suggestion-grid,
          .layout-dashboard .suggestion-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .layout-dashboard { display:block !important; }
          .layout-dashboard .sidebar { position:fixed; width:var(--sidebar-width,280px); z-index:90; }
        }
        @media (max-width: 900px) {
          .layout-switcher-button .layout-label { display:none; }
          .layout-switcher-menu { width:240px; }
          .layout-modern { padding:0; }
          .layout-modern .main-area { min-height:100vh; border-radius:0; border:0; }
          .layout-modern .sidebar { height:100vh; border-radius:0; }
          .layout-professional .other-list,
          .layout-dashboard .other-list { grid-template-columns:1fr; }
        }
        @media (max-width: 640px) {
          .layout-minimal .suggestion-grid,
          .layout-professional .suggestion-grid,
          .layout-dashboard .suggestion-grid { grid-template-columns:1fr; }
          .layout-minimal .topbar { width:calc(100% - 20px); }
          .layout-dashboard .topbar { margin:8px; }
          .layout-dashboard .chat-area { padding-left:14px; padding-right:14px; }
        }
      `}</style>
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      {/* ===================================================
          SIDEBAR
      =================================================== */}
      <aside className="sidebar" id="workspace-sidebar" aria-label="Workspace navigation">
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon"><Sparkles size={21} /></div>
            <div>
              <strong>
                Multi AI
              </strong>
              <span>
                Compare. Discover. Create.
              </span>
            </div>
            <button className="sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={19} /></button>
          </div>
          <button
            className="new-chat-button"
            onClick={
              startNewChat
            }
          >
            <Plus size={18} />
            New comparison
          </button>
        </div>
        <nav className="workspace-shortcuts" aria-label="Creative tools">
          <button onClick={() => { setShowImageCreator(true); setSidebarOpen(false); }}><ImagePlus size={18} /> Create an image <ArrowUpRight size={15} /></button>
          <button onClick={openAIReport}><BarChart3 size={18} /> Comparison report <ArrowUpRight size={15} /></button>
          <button onClick={openPromptLibrary}><Library size={18} /> Prompt Library <ArrowUpRight size={15} /></button>
        </nav>
        <label className="history-search"><Search size={16} /><input aria-label="Search conversation history" value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} placeholder="Search your chats" /></label>
        {/* HISTORY */}
        <div className="history-section">
          <div className="sidebar-label">
            Recent conversations <span>{history.length}</span>
          </div>
          {historyLoading && (
            <div className="sidebar-muted">
              Loading...
            </div>
          )}
          {!historyLoading &&
            history.length ===
              0 && (
              <div className="sidebar-muted">
                Your conversations will appear here. Start with a question below.
              </div>
            )}
          <div className="history-list">
            {historyQuery && !history.some(item => (item.prompt || "Untitled chat").toLowerCase().includes(historyQuery.toLowerCase())) && <p className="sidebar-muted">No matching conversations.</p>}
            {history.filter(item => (item.prompt || "Untitled chat").toLowerCase().includes(historyQuery.toLowerCase())).map(
              (item) => (
                <button
                  className="history-item"
                  key={item.id}
                  onClick={() => { openHistoryItem(item.id); setSidebarOpen(false); }}
                >
                  <div className="history-content">
                    <span className="history-title">
                      {item.prompt ||
                        "Untitled chat"}
                    </span>
                    <span className="history-type">
                      {item.interaction_type ===
                      "single"
                        ? item.model ||
                          item.selected_model ||
                          "AI Chat"
                        : "Compare All"}
                    </span>
                  </div>
                  <span
                    className="history-delete"
                    role="button"
                    tabIndex={0}
                    onClick={(
                      event
                    ) =>
                      deleteHistory(
                        event,
                        item.id
                      )
                    }
                    onKeyDown={(
                      event
                    ) => {
                      if (
                        event.key ===
                        "Enter"
                      ) {
                        deleteHistory(
                          event,
                          item.id
                        );
                      }
                    }}
                  >
                    ×
                  </span>
                </button>
              )
            )}
          </div>
        </div>
        {/* GENERATED IMAGE RECENTS */}
        <div className="image-recents-block">
          <div className="image-recents-heading">
            <span>
              Generated Images
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedHistoryImageId("");
                setShowImageHistory(true);
              }}
            >
              View all
            </button>
          </div>
          {imageRecentsLoading && (
            <div className="image-recents-muted">
              Loading images...
            </div>
          )}
          {!imageRecentsLoading &&
            imageRecents.length === 0 && (
              <div className="image-recents-muted">
                No generated images
              </div>
            )}
          <div className="image-recents-list">
            {imageRecents.map(
              (image) => {
                const recentImageUrl =
                  image?.image_url?.startsWith("http") ||
                  image?.image_url?.startsWith("data:")
                    ? image.image_url
                    : `${API_URL}${image.image_url || ""}`;
                return (
                  <button
                    type="button"
                    className="image-recent-item"
                    key={image.id}
                    onClick={() => {
                      setSelectedHistoryImageId(
                        image.id
                      );
                      setShowImageHistory(
                        true
                      );
                    }}
                  >
                    <span className="image-recent-thumb">
                      <img
                        src={recentImageUrl}
                        alt={
                          image.prompt ||
                          "Generated image"
                        }
                      />
                    </span>
                    <span className="image-recent-copy">
                      <strong>
                        {image.prompt ||
                          "Generated image"}
                      </strong>
                      <span>
                        {image.style ||
                          "AI image"}
                        {image.aspect_ratio
                          ? ` · ${image.aspect_ratio}`
                          : ""}
                      </span>
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>
        {/* PROFILE */}
        <div className="sidebar-bottom">
          <button
            className="help-sidebar-button"
            type="button"
            onClick={openHelp}
            aria-label="Open Help Center"
          >
            <CircleHelp size={18} />
            <span>Help</span>
            <ChevronRight size={16} />
          </button>
          {/* PROFILE */}
<div
            className="menu-container"
            style={{
              width: "100%",
            }}
          >
            <button
              className="user-box"
              style={{
                width: "100%",
                border: "none",
                background:
                  "transparent",
                textAlign: "left",
              }}
              onClick={() =>
                setShowProfile(
                  (previous) =>
                    !previous
                )
              }
            >
              <div className="user-avatar">
                {userInitial}
              </div>
              <div>
                <strong>
                  {user?.name ||
                    "User"}
                </strong>
                <span>
                  {user?.email ||
                    "MCA Project"}
                </span>
              </div>
            </button>
            {showProfile && (
              <div
                className="popup-menu"
                style={{
                  bottom: "55px",
                }}
              >
                <div className="menu-title">
                  Account
                </div>
                <button
                  type="button"
                  onClick={logout}
                >
                  <span>↪</span>
                  <div>
                    <strong>
                      Log out
                    </strong>
                    <small>
                      Sign out of your
                      account
                    </small>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
      {/* ===================================================
          MAIN
      =================================================== */}
      
      <main className="main-area">
        <header className="topbar">
          <div className="workspace-header-title">
            <button className="mobile-nav-toggle" aria-label="Open navigation" aria-expanded={sidebarOpen} aria-controls="workspace-sidebar" onClick={() => setSidebarOpen(true)}><PanelLeft size={21} /></button>
            <div>
            <h1>
              Workspace
            </h1>
            <p>
              A little more perspective.
            </p>
          </div>
          </div>
          <div className="topbar-actions">
            <div className="layout-switcher">
              <button
                type="button"
                className="layout-switcher-button"
                aria-expanded={showLayoutMenu}
                aria-haspopup="menu"
                onClick={() => setShowLayoutMenu((value) => !value)}
                title="Change workspace layout"
              >
                <Layers size={16} />
                <span className="layout-label">
                  {WORKSPACE_LAYOUTS.find((layout) => layout.id === workspaceLayout)?.name || "Classic"}
                </span>
                <span aria-hidden="true">▾</span>
              </button>
              {showLayoutMenu && (
                <div className="layout-switcher-menu" role="menu" aria-label="Workspace layout">
                  {WORKSPACE_LAYOUTS.map((layout) => (
                    <button
                      type="button"
                      role="menuitem"
                      key={layout.id}
                      className={workspaceLayout === layout.id ? "active" : ""}
                      onClick={() => changeWorkspaceLayout(layout.id)}
                    >
                      <span>{layout.name}</span>
                      <span className="layout-description">{layout.description}</span>
                      {workspaceLayout === layout.id && <small>✓</small>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className="share-button"
              onClick={shareConversation}
            >
              <ArrowUpRight size={16} /> Share chat
            </button>
          </div>
        </header>
        {/* =================================================
            CHAT AREA
        ================================================= */}
        <section className="chat-area">
          {messages.length ===
            0 && (
            <div className="welcome">
              <div className="welcome-eyebrow"><Sparkles size={15} /> MORE PERSPECTIVES. BETTER ANSWERS.</div>
              <h2>One question.<br /><span>More possibilities.</span></h2>
              <p>Explore answers from different AI models.<br className="desktop-break" /> Compare their perspectives and choose what works for you.</p>
              <div className="model-quick-picks" aria-label="Choose an AI mode">
                {MODEL_OPTIONS.map(model => <button key={model.id} type="button" aria-pressed={selectedModel === model.id} disabled={loading || uploading} onClick={() => setSelectedModel(model.id)} className={selectedModel === model.id ? "active" : ""}>
                  <span className={`model-mark mark-${model.id}`}>{model.icon}</span>{model.name}
                </button>)}
              </div>
              <div className="starter-heading">A place to start <span>Pick an idea to make it yours</span></div>
              <div className="suggestion-grid">
                {[
                  { icon: BookOpen, title: "Understand something", text: "Make a complex topic click", prompt: "Explain artificial intelligence in simple words, with a real-life example." },
                  { icon: Code2, title: "Build with code", text: "Turn an idea into a solution", prompt: "Write Python code for a simple calculator and explain how it works." },
                  { icon: Layers, title: "Compare perspectives", text: "See both sides of an idea", prompt: "Compare machine learning and deep learning, including when to use each." },
                  { icon: PenLine, title: "Find the right words", text: "Give your first draft a start", prompt: "Create a presentation outline about cloud computing for college students." },
                ].map(({icon: Icon, title, text, prompt: starter}) => <button key={title} onClick={() => { setPrompt(starter); textareaRef.current?.focus(); }}>
                  <span className="starter-icon"><Icon size={20} /></span><strong>{title}</strong><span>{text}</span><ArrowUpRight className="starter-arrow" size={16} />
                </button>)}
              </div>
            </div>
          )}
          {/* MESSAGES */}
          <div className="messages">
            {messages.map(
              (message) => (
                <div
                  className={`message-row ${
                    message.role ===
                    "user"
                      ? "user-row"
                      : "assistant-row"
                  }`}
                  key={message.id}
                >
                  {message.role ===
                  "user" ? (
                    <div className="user-message">
                      {message.attachment && (
                        <div className="message-attachment">
                          {message.attachment
                            .type ===
                            "image" &&
                            message.attachment
                              .preview && (
                              <img
                                src={
                                  message
                                    .attachment
                                    .preview
                                }
                                alt={
                                  message
                                    .attachment
                                    .name
                                }
                                className="message-image-preview"
                              />
                            )}
                          <div className="message-file-info">
                            <span>
                              {message
                                .attachment
                                .type ===
                              "image"
                                ? "🖼"
                                : "📄"}
                            </span>
                            <div>
                              <strong>
                                {
                                  message
                                    .attachment
                                    .name
                                }
                              </strong>
                              <small>
                                {
                                  message
                                    .attachment
                                    .formattedSize
                                }
                              </small>
                            </div>
                          </div>
                        </div>
                      )}
                      <div>
                        {
                          message.content
                        }
                      </div>
                    </div>
                  ) : message.type ===
                    "comparison" ? (
                    renderComparison(
                      message
                    )
                  ) : message.type ===
                    "single" ? (
                    renderSingleResponse(
                      message
                    )
                  ) : (
                    <div className="assistant-card error-card">
                      {
                        message.content
                      }
                    </div>
                  )}
                </div>
              )
            )}
            {/* LOADING */}
            {loading && (
              <div className="message-row assistant-row">
                <div className="thinking-card">
                  <div className="thinking-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div>
                    {selectedModel ===
                    "compare"
                      ? "Comparing AI models..."
                      : `Waiting for ${selectedModelInfo.name}...`}
                  </div>
                </div>
              </div>
            )}
            <div
              ref={
                messagesEndRef
              }
            />
          </div>
        </section>
        {/* =================================================
            ERROR
        ================================================= */}
        {error && (
          <div className="global-error">
            <span>
              {error}
            </span>
            <button
              onClick={() =>
                setError("")
              }
            >
              ×
            </button>
          </div>
        )}
        {/* =================================================
            COMPOSER
        ================================================= */}
        <div className="composer-wrapper">
          <div className="composer">
            {/* Hidden document input */}
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept=".pdf,.txt,.docx,.csv,.json"
              onChange={
                handleFileSelect
              }
            />
            {/* Hidden image input */}
            <input
              ref={imageInputRef}
              type="file"
              hidden
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={
                handleImageSelect
              }
            />
            {/* =============================================
                ATTACHMENT PREVIEW
            ============================================= */}
            {attachment && (
              <div className="attachment-preview">
                {attachment.type ===
                  "image" &&
                  attachment.preview && (
                    <img
                      src={
                        attachment.preview
                      }
                      alt={
                        attachment.name
                      }
                      className="attachment-thumbnail"
                    />
                  )}
                <div className="attachment-details">
                  <span className="attachment-icon">
                    {attachment.type ===
                    "image"
                      ? "🖼"
                      : "📄"}
                  </span>
                  <div>
                    <strong>
                      {
                        attachment.name
                      }
                    </strong>
                    <small>
                      {
                        attachment.formattedSize
                      }
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="attachment-remove"
                  onClick={
                    removeAttachment
                  }
                  title="Remove attachment"
                >
                  ×
                </button>
              </div>
            )}
            {/* UPLOAD STATUS */}
            {uploading && (
              <div className="upload-status">
                ⏳ Uploading attachment...
              </div>
            )}
            {!uploading &&
              uploadProgress &&
              attachment && (
                <div className="upload-success">
                  ✓{" "}
                  {uploadProgress}
                </div>
              )}
            {uploadError && (
              <div className="upload-error">
                {uploadError}
              </div>
            )}
            {/* TEXTAREA */}
            <textarea
              aria-label="Your question or prompt"
              ref={textareaRef}
              value={prompt}
              onChange={(
                event
              ) =>
                setPrompt(
                  event.target.value
                )
              }
              onKeyDown={
                handleKeyDown
              }
              placeholder={
                attachment
                  ? "Ask something about this attachment..."
                  : "Ask a question. Explore the possibilities..."
              }
              rows={1}
              disabled={
                loading ||
                uploading
              }
            />
            <div className="composer-bottom">
              <div className="composer-left">
                {/* =========================================
                    PLUS MENU
                ========================================= */}
                <div className="menu-container">
                  <button
                    className="circle-button"
                    onClick={() => {
                      setShowTools(
                        (previous) =>
                          !previous
                      );
                      setShowModels(
                        false
                      );
                    }}
                    title="Add"
                    type="button"
                  >
                    <Plus size={19} />
                  </button>
                  {showTools && (
                    <div className="popup-menu tools-menu">
                      <div className="menu-title">
                        Add & Create
                      </div>
                      {/* UPLOAD FILE */}
                      <button
                        type="button"
                        disabled={
                          uploading
                        }
                        onClick={() => {
                          setShowTools(
                            false
                          );
                          fileInputRef
                            .current
                            ?.click();
                        }}
                      >
                        <span>
                          📎
                        </span>
                        <div>
                          <strong>
                            Upload file
                          </strong>
                          <small>
                            PDF, DOCX, TXT,
                            CSV, JSON
                          </small>
                        </div>
                      </button>
                      {/* UPLOAD IMAGE */}
                      <button
                        type="button"
                        disabled={
                          uploading
                        }
                        onClick={() => {
                          setShowTools(
                            false
                          );
                          imageInputRef
                            .current
                            ?.click();
                        }}
                      >
                        <span>
                          🖼
                        </span>
                        <div>
                          <strong>
                            Upload image
                          </strong>
                          <small>
                            PNG, JPG, JPEG,
                            WEBP
                          </small>
                        </div>
                      </button>
                      <div className="menu-divider" />
                      {/* CREATE IMAGE */}
                      <button
                      type="button"
                      onClick={() => {
                        setShowTools(false);
                        setShowModels(false);
                        setShowProfile(false);
                        setShowImageCreator(true);
                      }}
                    >
                      <span>
                        ✦
                      </span>
                      <div>
                        <strong>
                          Create image
                        </strong>
                        <small>
                          Generate with AI
                        </small>
                      </div>
                    </button>
                      {/* WEB SEARCH */}
                      <div
                        style={{
                          padding: "4px 8px 8px",
                        }}
                      >
                        <WebSearchToggle
                          enabled={webSearchEnabled}
                          onChange={setWebSearchEnabled}
                          showDescription
                        />
                      </div>
                      <div className="menu-divider" />
                      {/* PRESENTATION */}
                      
                      {/* DOCUMENT */}
                      
                    </div>
                  )}
                </div>
                <button type="button" className={`workspace-search-toggle ${webSearchEnabled ? "active" : ""}`} aria-pressed={webSearchEnabled} disabled={loading || uploading} onClick={() => setWebSearchEnabled(value => !value)}><Globe size={16} /> Search</button>
                <button
                  type="button"
                  className="prompt-enhance-button"
                  disabled={loading || uploading || enhancingPrompt || !prompt.trim()}
                  onClick={enhanceCurrentPrompt}
                  title="Improve this prompt"
                >
                  <WandSparkles size={16} />
                  {enhancingPrompt ? "Enhancing..." : "Enhance"}
                </button>
                {/* =========================================
                    MODEL SELECTOR
                ========================================= */}
                <div className="menu-container">
                  <button
                    className="model-selector"
                    aria-expanded={showModels}
                    disabled={loading || uploading}
                    type="button"
                    onClick={() => {
                      setShowModels(
                        (previous) =>
                          !previous
                      );
                      setShowTools(
                        false
                      );
                    }}
                  >
                    <span className="selector-icon">
                      {
                        selectedModelInfo.icon
                      }
                    </span>
                    {
                      selectedModelInfo.name
                    }
                    <span className="chevron">
                      ▾
                    </span>
                  </button>
                  {showModels && (
                    <div className="popup-menu model-menu">
                      <div className="menu-title">
                        Choose AI mode
                      </div>
                      {MODEL_OPTIONS.map(
                        (model) => (
                          <button
                            key={
                              model.id
                            }
                            type="button"
                            className={
                              selectedModel ===
                              model.id
                                ? "selected-menu-item"
                                : ""
                            }
                            onClick={() => {
                              setSelectedModel(
                                model.id
                              );
                              setShowModels(
                                false
                              );
                            }}
                          >
                            <span className="menu-model-icon">
                              {
                                model.icon
                              }
                            </span>
                            <div>
                              <strong>
                                {
                                  model.name
                                }
                              </strong>
                              <small>
                                {model.id ===
                                "compare"
                                  ? "Compare all available models"
                                  : model.id === "auto"
                                    ? "Let the existing smart router choose"
                                    : `Ask ${model.name} only`}
                              </small>
                            </div>
                            {selectedModel ===
                              model.id && (
                              <span className="check">
                                ✓
                              </span>
                            )}
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
              {/* ===========================================
                  VOICE INPUT
              =========================================== */}
              <VoiceInput
                onTranscript={
                  handleVoiceTranscript
                }
                disabled={
                  loading ||
                  uploading
                }
                defaultLanguage="en-IN"
              />
              {/* ===========================================
                  SEND
              =========================================== */}
              <button
                className="send-button"
                disabled={
                  loading ||
                  uploading ||
                  !prompt.trim()
                }
                onClick={
                  sendMessage
                }
                aria-label={selectedModel === "compare" ? "Compare responses" : "Send prompt"}
                title={selectedModel === "compare" ? "Compare responses" : "Send prompt"}
                type="button"
              >
                <span>{loading ? "Working" : selectedModel === "compare" ? "Compare" : "Send"}</span><ArrowUp size={18} />
              </button>
            </div>
          </div>
          <div className="composer-note">
            AI responses may contain
            mistakes. Verify important
            information.
          </div>
        </div>
      </main>
      {/* ===================================================
          HELP CENTER
      =================================================== */}
      {showHelpMenu && (
        <div className="help-overlay" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setShowHelpMenu(false);
        }}>
          <section className="help-shell" aria-label="Help">
            <nav className="help-nav">
              <div className="help-nav-title">
                <h2>Help</h2>
                <button className="prompt-icon-button" type="button" onClick={() => setShowHelpMenu(false)} aria-label="Close help"><X size={18}/></button>
              </div>
              {[
                ["center","Help Center",CircleHelp],
                ["privacy","Privacy Center",ShieldCheck],
                ["releases","Release Notes",FileText],
                ["shortcuts","Keyboard Shortcuts",Keyboard],
              ].map(([id,label,Icon]) => (
                <button key={id} className={`help-item ${helpPage === id ? "active" : ""}`} type="button" onClick={() => setHelpPage(id)}>
                  <Icon size={19}/><span>{label}</span><ChevronRight size={15} style={{marginLeft:"auto",opacity:.5}}/>
                </button>
              ))}
              <div className="help-divider"/>
              {[
                ["about","About",Info],
                ["report","Report a Problem",Bug],
              ].map(([id,label,Icon]) => (
                <button key={id} className={`help-item ${helpPage === id ? "active" : ""}`} type="button" onClick={() => setHelpPage(id)}>
                  <Icon size={19}/><span>{label}</span><ChevronRight size={15} style={{marginLeft:"auto",opacity:.5}}/>
                </button>
              ))}
            </nav>
            <div className="help-content">
              {!helpPage ? (
                <div className="help-welcome"><div><CircleHelp size={42}/><h2>How can we help?</h2><p>Select a Help topic to get started.</p></div></div>
              ) : (
                <>
                  <h2>{HELP_PAGES[helpPage]?.title}</h2>
                  <p className="help-content-intro">Multi AI Comparator support and guidance</p>
                  {HELP_PAGES[helpPage]?.content.map(([title,description]) => (
                    <div className="help-topic" key={title}><strong>{title}</strong><p>{description}</p></div>
                  ))}
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================
          PROMPT LIBRARY
      =================================================== */}
      {showPromptLibrary && (
        <div className="prompt-library-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowPromptLibrary(false);
        }}>
          <section className="prompt-library-panel" aria-label="Prompt Library">
            <div className="prompt-module-header">
              <div>
                <h2>Prompt Library</h2>
                <p>Save, organize, favorite and reuse your best prompts.</p>
              </div>
              <div className="prompt-module-actions">
                <button className="prompt-primary" type="button" onClick={() => openPromptEditor()}>
                  <Plus size={16} /> New Prompt
                </button>
                <button className="prompt-icon-button" type="button" onClick={() => setShowPromptLibrary(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>
            </div>

            {promptEditor && (
              <div className="prompt-editor-form">
                <input value={promptEditorTitle} onChange={(e) => setPromptEditorTitle(e.target.value)} placeholder="Prompt title" />
                <select value={promptEditorCategory} onChange={(e) => setPromptEditorCategory(e.target.value)}>
                  <option>General</option>
                  <option>Coding</option>
                  <option>Study</option>
                  <option>Writing</option>
                  <option>Research</option>
                  <option>Creative</option>
                </select>
                <textarea value={promptEditorText} onChange={(e) => setPromptEditorText(e.target.value)} placeholder="Write your reusable prompt..." />
                <div className="prompt-editor-actions">
                  <button className="prompt-secondary" type="button" onClick={closePromptEditor}>Cancel</button>
                  <button className="prompt-primary" type="button" disabled={promptSaving} onClick={savePromptLibraryItem}>
                    <Save size={16} /> {promptSaving ? "Saving..." : "Save Prompt"}
                  </button>
                </div>
              </div>
            )}

            <div className="prompt-library-toolbar">
              <input value={promptLibrarySearch} onChange={(e) => setPromptLibrarySearch(e.target.value)} placeholder="Search saved prompts..." />
              <select value={promptLibraryCategory} onChange={(e) => setPromptLibraryCategory(e.target.value)}>
                <option>All</option>
                <option>General</option>
                <option>Coding</option>
                <option>Study</option>
                <option>Writing</option>
                <option>Research</option>
                <option>Creative</option>
              </select>
            </div>

            <div className="prompt-library-grid">
              {promptLibraryLoading ? (
                <div className="prompt-empty">Loading prompt library...</div>
              ) : (() => {
                const query = promptLibrarySearch.trim().toLowerCase();
                const items = promptLibrary.filter((item) => {
                  const matchesCategory = promptLibraryCategory === "All" || item.category === promptLibraryCategory;
                  const haystack = `${item.title || ""} ${item.prompt || ""} ${item.category || ""}`.toLowerCase();
                  return matchesCategory && (!query || haystack.includes(query));
                });
                if (!items.length) return <div className="prompt-empty">No saved prompts found.</div>;
                return items.map((item) => (
                  <article className="prompt-library-card" key={item.id}>
                    <div className="prompt-library-card-head">
                      <div>
                        <h3>{item.title}</h3>
                        <span className="prompt-category">{item.category || "General"}</span>
                      </div>
                      <button className="prompt-icon-button" type="button" onClick={() => togglePromptFavorite(item)} title="Favorite">
                        <Star size={17} fill={item.favorite ? "currentColor" : "none"} />
                      </button>
                    </div>
                    <p>{item.prompt}</p>
                    <div className="prompt-card-actions">
                      <button className="prompt-primary" type="button" onClick={() => useLibraryPrompt(item)}>Use Prompt</button>
                      <button className="prompt-secondary" type="button" onClick={() => openPromptEditor(item)}><Edit3 size={15} /> Edit</button>
                      <button className="prompt-secondary" type="button" onClick={() => deletePromptLibraryItem(item.id)}><Trash2 size={15} /> Delete</button>
                    </div>
                  </article>
                ));
              })()}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================
          PROMPT ENHANCER
      =================================================== */}
      {showEnhancedPrompt && (
        <div className="prompt-enhancer-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !enhancingPrompt) setShowEnhancedPrompt(false);
        }}>
          <section className="prompt-enhancer-panel" aria-label="Prompt Enhancer">
            <div className="prompt-module-header">
              <div>
                <h2><WandSparkles size={21} /> Prompt Enhancer</h2>
                <p>Improve clarity and structure before sending your prompt.</p>
              </div>
              <button className="prompt-icon-button" type="button" disabled={enhancingPrompt} onClick={() => setShowEnhancedPrompt(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {enhancingPrompt ? (
              <div className="prompt-empty">Enhancing your prompt...</div>
            ) : (
              <>
                <div className="enhanced-prompt-box">{enhancedPrompt || "No enhanced prompt returned."}</div>
                <div className="enhancer-actions">
                  <button className="prompt-secondary" type="button" onClick={() => setShowEnhancedPrompt(false)}>Cancel</button>
                  <button className="prompt-secondary" type="button" onClick={enhanceCurrentPrompt}>Regenerate</button>
                  <button className="prompt-primary" type="button" disabled={!enhancedPrompt.trim()} onClick={useEnhancedPrompt}>Use Enhanced</button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* ===================================================
          IMAGE CREATOR
      =================================================== */}
      <ImageCreator
        open={showImageCreator}
        onClose={() => {
          setShowImageCreator(false);
          loadImageRecents();
        }}
        apiBaseUrl={API_URL}
      />
      {/* ===================================================
          IMAGE HISTORY
      =================================================== */}
      <ImageHistory
        isOpen={showImageHistory}
        onClose={() => {
          setShowImageHistory(false);
          setSelectedHistoryImageId("");
          loadImageRecents();
        }}
        apiBaseUrl={API_URL}
        accessToken={getToken()}
        initialImageId={selectedHistoryImageId}
      />
</div>
  );
}
export default Workspace;