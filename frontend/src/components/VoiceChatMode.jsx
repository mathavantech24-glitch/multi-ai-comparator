import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";


// ============================================================
// VOICE CHAT MODE
// ============================================================
//
// PURPOSE:
//
// 1. Enable / disable Voice Conversation Mode
// 2. Automatically read the newest AI response
// 3. Pause / resume / stop AI speech
// 4. Mute / unmute automatic speech
// 5. English / Tamil speech selection
// 6. Speech speed control
// 7. Report speech state back to Workspace
//
// IMPORTANT:
//
// This component does NOT send prompts to the backend.
// Workspace.jsx remains responsible for:
//    VoiceInput -> prompt -> sendMessage()
//
// ============================================================


// ============================================================
// LANGUAGES
// ============================================================

const LANGUAGE_OPTIONS = [
  {
    value: "en-IN",
    label: "English",
    shortLabel: "EN",
  },

  {
    value: "ta-IN",
    label: "Tamil",
    shortLabel: "TA",
  },
];


// ============================================================
// SPEED OPTIONS
// ============================================================

const SPEED_OPTIONS = [
  {
    value: 0.75,
    label: "0.75× Slow",
  },

  {
    value: 1,
    label: "1× Normal",
  },

  {
    value: 1.25,
    label: "1.25×",
  },

  {
    value: 1.5,
    label: "1.5× Fast",
  },

  {
    value: 1.75,
    label: "1.75×",
  },

  {
    value: 2,
    label: "2× Very Fast",
  },
];


// ============================================================
// CLEAN AI RESPONSE FOR SPEECH
// ============================================================

function cleanTextForSpeech(text = "") {
  if (!text) {
    return "";
  }

  return String(text)

    // --------------------------------------------------------
    // Remove fenced-code markers.
    // Keep the code content.
    // --------------------------------------------------------

    .replace(
      /```[\w#+.-]*\n?([\s\S]*?)```/g,
      "$1"
    )

    // --------------------------------------------------------
    // Inline code
    // --------------------------------------------------------

    .replace(
      /`([^`]+)`/g,
      "$1"
    )

    // --------------------------------------------------------
    // Markdown images
    // --------------------------------------------------------

    .replace(
      /!\[([^\]]*)\]\([^)]+\)/g,
      "$1"
    )

    // --------------------------------------------------------
    // Markdown links
    // --------------------------------------------------------

    .replace(
      /\[([^\]]+)\]\([^)]+\)/g,
      "$1"
    )

    // --------------------------------------------------------
    // Headings
    // --------------------------------------------------------

    .replace(
      /^#{1,6}\s+/gm,
      ""
    )

    // --------------------------------------------------------
    // Blockquotes
    // --------------------------------------------------------

    .replace(
      /^>\s?/gm,
      ""
    )

    // --------------------------------------------------------
    // Bold
    // --------------------------------------------------------

    .replace(
      /\*\*([^*]+)\*\*/g,
      "$1"
    )

    .replace(
      /__([^_]+)__/g,
      "$1"
    )

    // --------------------------------------------------------
    // Italic
    // --------------------------------------------------------

    .replace(
      /\*([^*]+)\*/g,
      "$1"
    )

    .replace(
      /_([^_]+)_/g,
      "$1"
    )

    // --------------------------------------------------------
    // Horizontal rules
    // --------------------------------------------------------

    .replace(
      /^[-*_]{3,}\s*$/gm,
      ""
    )

    // --------------------------------------------------------
    // Bullet markers
    // --------------------------------------------------------

    .replace(
      /^\s*[-*+]\s+/gm,
      ""
    )

    // --------------------------------------------------------
    // Numbered lists
    // --------------------------------------------------------

    .replace(
      /^\s*\d+[.)]\s+/gm,
      ""
    )

    // --------------------------------------------------------
    // HTML
    // --------------------------------------------------------

    .replace(
      /<[^>]*>/g,
      " "
    )

    // --------------------------------------------------------
    // URLs
    // --------------------------------------------------------

    .replace(
      /https?:\/\/[^\s]+/gi,
      ""
    )

    // --------------------------------------------------------
    // Markdown table separators
    // --------------------------------------------------------

    .replace(
      /^\s*\|?[\s:-]+\|[\s|:-]*$/gm,
      ""
    )

    // --------------------------------------------------------
    // Make table pipes easier to speak
    // --------------------------------------------------------

    .replace(
      /\|/g,
      ". "
    )

    // --------------------------------------------------------
    // Remove repeated spaces
    // --------------------------------------------------------

    .replace(
      /[ \t]+/g,
      " "
    )

    // --------------------------------------------------------
    // Limit blank lines
    // --------------------------------------------------------

    .replace(
      /\n{3,}/g,
      "\n\n"
    )

    .trim();
}


// ============================================================
// COMPONENT
// ============================================================

function VoiceChatMode({
  response = "",
  responseId = "",
  modelName = "AI",
  disabled = false,
  defaultLanguage = "en-IN",
  autoRead = true,
  onModeChange,
  onSpeakingChange,
  onSpeechEnd,
}) {
  // ==========================================================
  // REFS
  // ==========================================================

  const utteranceRef =
    useRef(null);

  const lastReadResponseRef =
    useRef("");

  const mountedRef =
    useRef(true);


  // ==========================================================
  // STATE
  // ==========================================================

  const [
    supported,
    setSupported,
  ] = useState(true);


  const [
    voiceMode,
    setVoiceMode,
  ] = useState(false);


  const [
    muted,
    setMuted,
  ] = useState(false);


  const [
    speechStatus,
    setSpeechStatus,
  ] = useState("idle");


  const [
    language,
    setLanguage,
  ] = useState(
    defaultLanguage
  );


  const [
    rate,
    setRate,
  ] = useState(1);


  const [
    voices,
    setVoices,
  ] = useState([]);


  const [
    selectedVoice,
    setSelectedVoice,
  ] = useState("");


  const [
    showSettings,
    setShowSettings,
  ] = useState(false);


  const [
    error,
    setError,
  ] = useState("");


  // ==========================================================
  // SPEECH SUPPORT
  // ==========================================================

  useEffect(() => {
    if (
      typeof window ===
      "undefined"
    ) {
      setSupported(false);

      return;
    }


    const isSupported =
      "speechSynthesis" in
        window &&
      "SpeechSynthesisUtterance" in
        window;


    setSupported(
      isSupported
    );
  }, []);


  // ==========================================================
  // LOAD BROWSER VOICES
  // ==========================================================

  useEffect(() => {
    if (!supported) {
      return undefined;
    }


    const loadVoices = () => {
      const available =
        window.speechSynthesis
          .getVoices();


      setVoices(
        available
      );
    };


    loadVoices();


    window.speechSynthesis
      .addEventListener(
        "voiceschanged",
        loadVoices
      );


    return () => {
      window.speechSynthesis
        .removeEventListener(
          "voiceschanged",
          loadVoices
        );
    };

  }, [supported]);


  // ==========================================================
  // SELECT BEST VOICE WHEN LANGUAGE CHANGES
  // ==========================================================

  useEffect(() => {
    if (
      voices.length === 0
    ) {
      return;
    }


    const exactVoice =
      voices.find(
        (voice) =>
          voice.lang
            ?.toLowerCase() ===
          language.toLowerCase()
      );


    const languagePrefix =
      language
        .split("-")[0]
        .toLowerCase();


    const matchingVoice =
      voices.find(
        (voice) =>
          voice.lang
            ?.toLowerCase()
            .startsWith(
              languagePrefix
            )
      );


    const fallback =
      exactVoice ||
      matchingVoice ||
      voices[0];


    if (fallback) {
      setSelectedVoice(
        fallback.name
      );
    }

  }, [
    language,
    voices,
  ]);


  // ==========================================================
  // REPORT MODE CHANGE
  // ==========================================================

  useEffect(() => {
    if (
      typeof onModeChange ===
      "function"
    ) {
      onModeChange(
        voiceMode
      );
    }
  }, [
    voiceMode,
    onModeChange,
  ]);


  // ==========================================================
  // REPORT SPEAKING STATE
  // ==========================================================

  useEffect(() => {
    if (
      typeof onSpeakingChange ===
      "function"
    ) {
      onSpeakingChange(
        speechStatus
      );
    }
  }, [
    speechStatus,
    onSpeakingChange,
  ]);


  // ==========================================================
  // STOP SPEECH
  // ==========================================================

  const stopSpeech =
    useCallback(() => {
      if (!supported) {
        return;
      }


      window.speechSynthesis
        .cancel();


      utteranceRef.current =
        null;


      if (mountedRef.current) {
        setSpeechStatus(
          "idle"
        );
      }
    }, [supported]);


  // ==========================================================
  // CREATE UTTERANCE
  // ==========================================================

  const createUtterance =
    useCallback(
      (text) => {
        if (
          !supported ||
          !text
        ) {
          return null;
        }


        const utterance =
          new SpeechSynthesisUtterance(
            text
          );


        const voice =
          voices.find(
            (item) =>
              item.name ===
              selectedVoice
          );


        if (voice) {
          utterance.voice =
            voice;

          utterance.lang =
            voice.lang;
        } else {
          utterance.lang =
            language;
        }


        utterance.rate =
          Number(rate);

        utterance.pitch =
          1;

        utterance.volume =
          1;


        // ----------------------------------------------------
        // START
        // ----------------------------------------------------

        utterance.onstart =
          () => {
            if (
              !mountedRef.current
            ) {
              return;
            }


            setSpeechStatus(
              "speaking"
            );

            setError("");
          };


        // ----------------------------------------------------
        // PAUSE
        // ----------------------------------------------------

        utterance.onpause =
          () => {
            if (
              mountedRef.current
            ) {
              setSpeechStatus(
                "paused"
              );
            }
          };


        // ----------------------------------------------------
        // RESUME
        // ----------------------------------------------------

        utterance.onresume =
          () => {
            if (
              mountedRef.current
            ) {
              setSpeechStatus(
                "speaking"
              );
            }
          };


        // ----------------------------------------------------
        // END
        // ----------------------------------------------------

        utterance.onend =
          () => {
            utteranceRef.current =
              null;


            if (
              mountedRef.current
            ) {
              setSpeechStatus(
                "idle"
              );
            }


            if (
              typeof onSpeechEnd ===
              "function"
            ) {
              onSpeechEnd();
            }
          };


        // ----------------------------------------------------
        // ERROR
        // ----------------------------------------------------

        utterance.onerror =
          (event) => {
            utteranceRef.current =
              null;


            if (
              !mountedRef.current
            ) {
              return;
            }


            if (
              event.error !==
                "canceled" &&
              event.error !==
                "interrupted"
            ) {
              console.error(
                "Voice chat speech error:",
                event.error
              );


              setError(
                `Speech error: ${
                  event.error ||
                  "unknown error"
                }`
              );
            }


            setSpeechStatus(
              "idle"
            );
          };


        return utterance;
      },
      [
        supported,
        voices,
        selectedVoice,
        language,
        rate,
        onSpeechEnd,
      ]
    );


  // ==========================================================
  // SPEAK
  // ==========================================================

  const speak =
    useCallback(
      (rawText) => {
        if (
          !supported ||
          muted
        ) {
          return;
        }


        const text =
          cleanTextForSpeech(
            rawText
          );


        if (!text) {
          return;
        }


        window.speechSynthesis
          .cancel();


        const utterance =
          createUtterance(
            text
          );


        if (!utterance) {
          return;
        }


        utteranceRef.current =
          utterance;


        window.speechSynthesis
          .speak(
            utterance
          );
      },
      [
        supported,
        muted,
        createUtterance,
      ]
    );


  // ==========================================================
  // AUTOMATICALLY READ NEW AI RESPONSE
  // ==========================================================

  useEffect(() => {
    if (
      !voiceMode ||
      !autoRead ||
      muted ||
      disabled ||
      !response
    ) {
      return;
    }


    const identity =
      responseId ||
      response;


    // Do not automatically read
    // the same response twice.

    if (
      lastReadResponseRef
        .current === identity
    ) {
      return;
    }


    lastReadResponseRef.current =
      identity;


    speak(
      response
    );

  }, [
    voiceMode,
    autoRead,
    muted,
    disabled,
    response,
    responseId,
    speak,
  ]);


  // ==========================================================
  // PAUSE
  // ==========================================================

  const pauseSpeech = () => {
    if (
      !supported ||
      speechStatus !==
        "speaking"
    ) {
      return;
    }


    window.speechSynthesis
      .pause();


    setSpeechStatus(
      "paused"
    );
  };


  // ==========================================================
  // RESUME
  // ==========================================================

  const resumeSpeech = () => {
    if (
      !supported ||
      speechStatus !==
        "paused"
    ) {
      return;
    }


    window.speechSynthesis
      .resume();


    setSpeechStatus(
      "speaking"
    );
  };


  // ==========================================================
  // READ CURRENT RESPONSE
  // ==========================================================

  const readCurrentResponse =
    () => {
      if (!response) {
        setError(
          "There is no AI response to read yet."
        );

        return;
      }


      speak(
        response
      );
    };


  // ==========================================================
  // TOGGLE VOICE MODE
  // ==========================================================

  const toggleVoiceMode =
    () => {
      if (
        disabled ||
        !supported
      ) {
        return;
      }


      setError("");


      setVoiceMode(
        (current) => {
          const next =
            !current;


          if (!next) {
            stopSpeech();
          }


          return next;
        }
      );
    };


  // ==========================================================
  // TOGGLE MUTE
  // ==========================================================

  const toggleMute =
    () => {
      setMuted(
        (current) => {
          const next =
            !current;


          if (next) {
            stopSpeech();
          }


          return next;
        }
      );
    };


  // ==========================================================
  // CHANGE LANGUAGE
  // ==========================================================

  const handleLanguageChange =
    (event) => {
      const value =
        event.target.value;


      stopSpeech();

      setLanguage(
        value
      );

      setError("");
    };


  // ==========================================================
  // CHANGE VOICE
  // ==========================================================

  const handleVoiceChange =
    (event) => {
      stopSpeech();

      setSelectedVoice(
        event.target.value
      );
    };


  // ==========================================================
  // CHANGE SPEED
  // ==========================================================

  const handleRateChange =
    (event) => {
      stopSpeech();

      setRate(
        Number(
          event.target.value
        )
      );
    };


  // ==========================================================
  // CLEANUP
  // ==========================================================

  useEffect(() => {
    mountedRef.current =
      true;


    return () => {
      mountedRef.current =
        false;


      if (
        typeof window !==
          "undefined" &&
        "speechSynthesis" in
          window
      ) {
        window.speechSynthesis
          .cancel();
      }


      utteranceRef.current =
        null;
    };

  }, []);


  // ==========================================================
  // CURRENT LANGUAGE
  // ==========================================================

  const currentLanguage =
    LANGUAGE_OPTIONS.find(
      (item) =>
        item.value ===
        language
    ) ||
    LANGUAGE_OPTIONS[0];


  // ==========================================================
  // UNSUPPORTED
  // ==========================================================

  if (!supported) {
    return (
      <div
        style={
          styles.wrapper
        }
      >
        <button
          type="button"
          disabled
          style={{
            ...styles.modeButton,
            ...styles.disabledButton,
          }}
          title="Voice conversation is not supported by this browser"
        >
          <HeadphonesIcon />

          Voice Mode
        </button>
      </div>
    );
  }


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div
      style={
        styles.wrapper
      }
    >

      {/* ======================================================
          VOICE MODE BUTTON
      ====================================================== */}

      <button
        type="button"
        onClick={
          toggleVoiceMode
        }
        disabled={
          disabled
        }
        style={{
          ...styles.modeButton,

          ...(voiceMode
            ? styles.modeButtonActive
            : {}),

          ...(disabled
            ? styles.disabledButton
            : {}),
        }}
        title={
          voiceMode
            ? "Turn off Voice Conversation Mode"
            : "Turn on Voice Conversation Mode"
        }
      >

        <HeadphonesIcon />


        <span>
          Voice Mode
        </span>


        <span
          style={{
            ...styles.modeIndicator,

            ...(voiceMode
              ? styles.modeIndicatorActive
              : {}),
          }}
        />

      </button>


      {/* ======================================================
          ACTIVE CONTROLS
      ====================================================== */}

      {voiceMode && (

        <div
          style={
            styles.controls
          }
        >

          {/* --------------------------------------------------
              STATUS
          -------------------------------------------------- */}

          <div
            style={
              styles.status
            }
          >

            <span
              style={{
                ...styles.statusDot,

                ...(speechStatus ===
                "speaking"
                  ? styles.speakingDot
                  : {}),

                ...(speechStatus ===
                "paused"
                  ? styles.pausedDot
                  : {}),
              }}
            />


            <span>
              {speechStatus ===
              "speaking"
                ? "AI Speaking"
                : speechStatus ===
                  "paused"
                ? "Paused"
                : muted
                ? "Muted"
                : "Ready"}
            </span>

          </div>


          {/* --------------------------------------------------
              READ
          -------------------------------------------------- */}

          {speechStatus ===
            "idle" &&
            !muted && (

              <button
                type="button"
                onClick={
                  readCurrentResponse
                }
                disabled={
                  !response
                }
                style={{
                  ...styles.iconButton,

                  ...(!response
                    ? styles.disabledButton
                    : {}),
                }}
                title="Read current AI response"
              >
                <SpeakerIcon />
              </button>

            )}


          {/* --------------------------------------------------
              PAUSE
          -------------------------------------------------- */}

          {speechStatus ===
            "speaking" && (

            <button
              type="button"
              onClick={
                pauseSpeech
              }
              style={
                styles.iconButton
              }
              title="Pause AI speech"
            >
              <PauseIcon />
            </button>

          )}


          {/* --------------------------------------------------
              RESUME
          -------------------------------------------------- */}

          {speechStatus ===
            "paused" && (

            <button
              type="button"
              onClick={
                resumeSpeech
              }
              style={
                styles.iconButton
              }
              title="Resume AI speech"
            >
              <PlayIcon />
            </button>

          )}


          {/* --------------------------------------------------
              STOP
          -------------------------------------------------- */}

          {speechStatus !==
            "idle" && (

            <button
              type="button"
              onClick={
                stopSpeech
              }
              style={
                styles.iconButton
              }
              title="Stop AI speech"
            >
              <StopIcon />
            </button>

          )}


          {/* --------------------------------------------------
              MUTE
          -------------------------------------------------- */}

          <button
            type="button"
            onClick={
              toggleMute
            }
            style={{
              ...styles.iconButton,

              ...(muted
                ? styles.mutedButton
                : {}),
            }}
            title={
              muted
                ? "Unmute automatic AI speech"
                : "Mute automatic AI speech"
            }
          >
            {muted ? (
              <MutedIcon />
            ) : (
              <SpeakerIcon />
            )}
          </button>


          {/* --------------------------------------------------
              LANGUAGE
          -------------------------------------------------- */}

          <button
            type="button"
            onClick={() =>
              setShowSettings(
                (current) =>
                  !current
              )
            }
            style={
              styles.languageButton
            }
            title="Voice settings"
          >
            {
              currentLanguage.shortLabel
            }

            <span
              style={
                styles.chevron
              }
            >
              ▾
            </span>
          </button>

        </div>

      )}


      {/* ======================================================
          SETTINGS
      ====================================================== */}

      {voiceMode &&
        showSettings && (

        <div
          style={
            styles.settingsPanel
          }
        >

          <div
            style={
              styles.settingsHeader
            }
          >

            <div>

              <div
                style={
                  styles.settingsTitle
                }
              >
                Voice Conversation
              </div>


              <div
                style={
                  styles.settingsSubtitle
                }
              >
                AI response speech settings
              </div>

            </div>


            <button
              type="button"
              onClick={() =>
                setShowSettings(
                  false
                )
              }
              style={
                styles.closeButton
              }
              aria-label="Close voice settings"
            >
              ×
            </button>

          </div>


          {/* ==================================================
              MODEL
          ================================================== */}

          <div
            style={
              styles.modelInfo
            }
          >
            <span>
              Speaking model
            </span>

            <strong>
              {modelName}
            </strong>
          </div>


          {/* ==================================================
              LANGUAGE
          ================================================== */}

          <label
            style={
              styles.field
            }
          >

            <span
              style={
                styles.fieldLabel
              }
            >
              Language
            </span>


            <select
              value={
                language
              }
              onChange={
                handleLanguageChange
              }
              style={
                styles.select
              }
            >

              {LANGUAGE_OPTIONS.map(
                (item) => (

                  <option
                    key={
                      item.value
                    }
                    value={
                      item.value
                    }
                  >
                    {item.label}
                  </option>

                )
              )}

            </select>

          </label>


          {/* ==================================================
              VOICE
          ================================================== */}

          <label
            style={
              styles.field
            }
          >

            <span
              style={
                styles.fieldLabel
              }
            >
              Voice
            </span>


            <select
              value={
                selectedVoice
              }
              onChange={
                handleVoiceChange
              }
              style={
                styles.select
              }
            >

              {voices.length ===
              0 ? (

                <option value="">
                  Default system voice
                </option>

              ) : (

                voices.map(
                  (
                    voice,
                    index
                  ) => (

                    <option
                      key={
                        `${voice.name}-${index}`
                      }
                      value={
                        voice.name
                      }
                    >
                      {voice.name}
                      {" — "}
                      {voice.lang}
                    </option>

                  )
                )

              )}

            </select>

          </label>


          {/* ==================================================
              SPEED
          ================================================== */}

          <label
            style={
              styles.field
            }
          >

            <span
              style={
                styles.fieldLabel
              }
            >
              Speech Speed
            </span>


            <select
              value={
                rate
              }
              onChange={
                handleRateChange
              }
              style={
                styles.select
              }
            >

              {SPEED_OPTIONS.map(
                (item) => (

                  <option
                    key={
                      item.value
                    }
                    value={
                      item.value
                    }
                  >
                    {item.label}
                  </option>

                )
              )}

            </select>

          </label>


          {/* ==================================================
              AUTO READ
          ================================================== */}

          <div
            style={
              styles.autoReadInfo
            }
          >

            <span
              style={
                styles.autoReadIcon
              }
            >
              🔊
            </span>


            <div>

              <strong>
                Automatic Read Aloud
              </strong>


              <p>
                {autoRead
                  ? "New AI responses will be spoken automatically while Voice Mode is active."
                  : "Automatic response reading is currently disabled by the parent component."}
              </p>

            </div>

          </div>


          {/* ==================================================
              MANUAL READ
          ================================================== */}

          <button
            type="button"
            onClick={
              readCurrentResponse
            }
            disabled={
              !response ||
              muted
            }
            style={{
              ...styles.readButton,

              ...(
                !response ||
                muted
                  ? styles.disabledButton
                  : {}
              ),
            }}
          >
            <SpeakerIcon />

            Read Current Response
          </button>


          {/* ==================================================
              ERROR
          ================================================== */}

          {error && (

            <div
              style={
                styles.error
              }
            >
              {error}
            </div>

          )}

        </div>

      )}


      {/* ======================================================
          SMALL ERROR
      ====================================================== */}

      {error &&
        !showSettings && (

        <div
          style={
            styles.errorPopup
          }
        >

          <span>
            {error}
          </span>


          <button
            type="button"
            onClick={() =>
              setError("")
            }
            style={
              styles.errorClose
            }
          >
            ×
          </button>

        </div>

      )}

    </div>
  );
}


// ============================================================
// ICONS
// ============================================================

function HeadphonesIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />

      <path d="M18 19h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2h-1z" />

      <path d="M6 19H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h1z" />
    </svg>
  );
}


function SpeakerIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />

      <path d="M15.5 8.5a5 5 0 0 1 0 7" />

      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}


function MutedIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />

      <path d="m23 9-6 6" />

      <path d="m17 9 6 6" />
    </svg>
  );
}


function PauseIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="4"
        width="4"
        height="16"
        rx="1"
      />

      <rect
        x="14"
        y="4"
        width="4"
        height="16"
        rx="1"
      />
    </svg>
  );
}


function PlayIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M7 4v16l13-8z" />
    </svg>
  );
}


function StopIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="2"
      />
    </svg>
  );
}


// ============================================================
// STYLES
// ============================================================

const styles = {

  wrapper: {
    position: "relative",

    display: "inline-flex",

    alignItems: "center",

    gap: "6px",
  },


  // ==========================================================
  // MODE
  // ==========================================================

  modeButton: {
    minHeight: "38px",

    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "7px",

    padding: "8px 11px",

    border:
      "1px solid #dedede",

    borderRadius: "10px",

    background:
      "#ffffff",

    color:
      "#4b4b4b",

    fontFamily:
      "inherit",

    fontSize:
      "11px",

    fontWeight:
      "600",

    cursor:
      "pointer",

    whiteSpace:
      "nowrap",

    transition:
      "all 0.15s ease",
  },


  modeButtonActive: {
    border:
      "1px solid #a9dbce",

    background:
      "#eef9f6",

    color:
      "#08765c",
  },


  modeIndicator: {
    width:
      "7px",

    height:
      "7px",

    borderRadius:
      "50%",

    background:
      "#bbbbbb",
  },


  modeIndicatorActive: {
    background:
      "#10a37f",

    boxShadow:
      "0 0 0 3px rgba(16,163,127,0.12)",
  },


  disabledButton: {
    opacity:
      0.45,

    cursor:
      "not-allowed",
  },


  // ==========================================================
  // CONTROLS
  // ==========================================================

  controls: {
    display:
      "inline-flex",

    alignItems:
      "center",

    gap:
      "4px",

    padding:
      "3px",

    border:
      "1px solid #e6e6e6",

    borderRadius:
      "10px",

    background:
      "#ffffff",
  },


  status: {
    display:
      "inline-flex",

    alignItems:
      "center",

    gap:
      "5px",

    padding:
      "0 7px",

    color:
      "#777777",

    fontSize:
      "9px",

    fontWeight:
      "600",

    whiteSpace:
      "nowrap",
  },


  statusDot: {
    width:
      "6px",

    height:
      "6px",

    borderRadius:
      "50%",

    background:
      "#b8b8b8",
  },


  speakingDot: {
    background:
      "#10a37f",

    boxShadow:
      "0 0 0 3px rgba(16,163,127,0.12)",
  },


  pausedDot: {
    background:
      "#d49a00",
  },


  iconButton: {
    width:
      "32px",

    height:
      "32px",

    display:
      "inline-flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    padding:
      0,

    border:
      "none",

    borderRadius:
      "7px",

    background:
      "transparent",

    color:
      "#555555",

    cursor:
      "pointer",
  },


  mutedButton: {
    background:
      "#fff1f1",

    color:
      "#c93c3c",
  },


  languageButton: {
    minWidth:
      "44px",

    height:
      "32px",

    display:
      "inline-flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    gap:
      "3px",

    padding:
      "0 7px",

    border:
      "none",

    borderRadius:
      "7px",

    background:
      "#f5f5f5",

    color:
      "#555555",

    fontFamily:
      "inherit",

    fontSize:
      "9px",

    fontWeight:
      "800",

    cursor:
      "pointer",
  },


  chevron: {
    fontSize:
      "7px",

    color:
      "#999999",
  },


  // ==========================================================
  // SETTINGS
  // ==========================================================

  settingsPanel: {
    position:
      "absolute",

    right:
      0,

    bottom:
      "calc(100% + 10px)",

    zIndex:
      4000,

    width:
      "310px",

    padding:
      "14px",

    boxSizing:
      "border-box",

    border:
      "1px solid #e3e3e3",

    borderRadius:
      "14px",

    background:
      "#ffffff",

    boxShadow:
      "0 16px 45px rgba(0,0,0,0.15)",
  },


  settingsHeader: {
    display:
      "flex",

    alignItems:
      "flex-start",

    justifyContent:
      "space-between",

    gap:
      "10px",

    marginBottom:
      "13px",
  },


  settingsTitle: {
    color:
      "#202123",

    fontSize:
      "13px",

    fontWeight:
      "700",
  },


  settingsSubtitle: {
    marginTop:
      "2px",

    color:
      "#999999",

    fontSize:
      "9px",
  },


  closeButton: {
    width:
      "27px",

    height:
      "27px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    padding:
      0,

    border:
      "none",

    borderRadius:
      "6px",

    background:
      "transparent",

    color:
      "#777777",

    fontSize:
      "18px",

    cursor:
      "pointer",
  },


  modelInfo: {
    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "space-between",

    gap:
      "10px",

    marginBottom:
      "12px",

    padding:
      "9px 10px",

    borderRadius:
      "8px",

    background:
      "#f7f7f8",

    color:
      "#777777",

    fontSize:
      "9px",
  },


  field: {
    display:
      "flex",

    flexDirection:
      "column",

    gap:
      "5px",

    marginBottom:
      "10px",
  },


  fieldLabel: {
    color:
      "#777777",

    fontSize:
      "9px",

    fontWeight:
      "700",

    textTransform:
      "uppercase",

    letterSpacing:
      "0.04em",
  },


  select: {
    width:
      "100%",

    height:
      "36px",

    padding:
      "0 9px",

    boxSizing:
      "border-box",

    border:
      "1px solid #dddddd",

    borderRadius:
      "8px",

    background:
      "#ffffff",

    color:
      "#333333",

    fontFamily:
      "inherit",

    fontSize:
      "10px",

    outline:
      "none",
  },


  autoReadInfo: {
    display:
      "flex",

    alignItems:
      "flex-start",

    gap:
      "9px",

    marginTop:
      "4px",

    padding:
      "10px",

    borderRadius:
      "9px",

    background:
      "#f4faf8",

    color:
      "#4c625c",

    fontSize:
      "9px",

    lineHeight:
      1.5,
  },


  autoReadIcon: {
    fontSize:
      "14px",
  },


  readButton: {
    width:
      "100%",

    minHeight:
      "36px",

    display:
      "flex",

    alignItems:
      "center",

    justifyContent:
      "center",

    gap:
      "7px",

    marginTop:
      "11px",

    border:
      "1px solid #b9dfd5",

    borderRadius:
      "8px",

    background:
      "#eff9f6",

    color:
      "#08765c",

    fontFamily:
      "inherit",

    fontSize:
      "10px",

    fontWeight:
      "700",

    cursor:
      "pointer",
  },


  // ==========================================================
  // ERROR
  // ==========================================================

  error: {
    marginTop:
      "9px",

    padding:
      "8px",

    borderRadius:
      "7px",

    background:
      "#fff2f2",

    color:
      "#a94444",

    fontSize:
      "9px",

    lineHeight:
      1.4,
  },


  errorPopup: {
    position:
      "absolute",

    right:
      0,

    bottom:
      "calc(100% + 10px)",

    zIndex:
      4100,

    width:
      "260px",

    display:
      "flex",

    alignItems:
      "flex-start",

    justifyContent:
      "space-between",

    gap:
      "8px",

    padding:
      "10px",

    border:
      "1px solid #efcccc",

    borderRadius:
      "9px",

    background:
      "#fff5f5",

    color:
      "#9e4646",

    fontSize:
      "9px",

    lineHeight:
      1.4,

    boxShadow:
      "0 10px 30px rgba(0,0,0,0.12)",
  },


  errorClose: {
    padding:
      0,

    border:
      "none",

    background:
      "transparent",

    color:
      "#a56c6c",

    fontSize:
      "16px",

    cursor:
      "pointer",
  },

};


export default VoiceChatMode;