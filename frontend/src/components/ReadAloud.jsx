import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";


// ============================================================
// CLEAN MARKDOWN FOR SPEECH
// ============================================================

function cleanTextForSpeech(text = "") {
  if (!text) {
    return "";
  }

  return String(text)

    // Fenced code block:
    // keep code text but remove ```language markers.
    .replace(
      /```[\w#+.-]*\n?([\s\S]*?)```/g,
      "$1"
    )

    // Inline code.
    .replace(
      /`([^`]+)`/g,
      "$1"
    )

    // Markdown images.
    .replace(
      /!\[([^\]]*)\]\([^)]+\)/g,
      "$1"
    )

    // Markdown links.
    .replace(
      /\[([^\]]+)\]\([^)]+\)/g,
      "$1"
    )

    // Headings.
    .replace(
      /^#{1,6}\s+/gm,
      ""
    )

    // Blockquotes.
    .replace(
      /^>\s?/gm,
      ""
    )

    // Bold.
    .replace(
      /\*\*([^*]+)\*\*/g,
      "$1"
    )

    .replace(
      /__([^_]+)__/g,
      "$1"
    )

    // Italic.
    .replace(
      /\*([^*]+)\*/g,
      "$1"
    )

    .replace(
      /_([^_]+)_/g,
      "$1"
    )

    // Horizontal rules.
    .replace(
      /^[-*_]{3,}\s*$/gm,
      ""
    )

    // Bullet markers.
    .replace(
      /^\s*[-*+]\s+/gm,
      ""
    )

    // Numbered list markers.
    .replace(
      /^\s*\d+[.)]\s+/gm,
      ""
    )

    // HTML tags.
    .replace(
      /<[^>]*>/g,
      " "
    )

    // URLs.
    .replace(
      /https?:\/\/[^\s]+/gi,
      ""
    )

    // Repeated spaces.
    .replace(
      /[ \t]+/g,
      " "
    )

    // Excessive blank lines.
    .replace(
      /\n{3,}/g,
      "\n\n"
    )

    .trim();
}


// ============================================================
// COMPONENT
// ============================================================

function ReadAloud({
  text = "",
  compact = false,
}) {
  const [voices, setVoices] =
    useState([]);

  const [
    selectedVoice,
    setSelectedVoice,
  ] = useState("");

  const [rate, setRate] =
    useState(1);

  const [status, setStatus] =
    useState("idle");

  const [
    showSettings,
    setShowSettings,
  ] = useState(false);

  const utteranceRef =
    useRef(null);


  // ==========================================================
  // BROWSER SUPPORT
  // ==========================================================

  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;


  // ==========================================================
  // CLEAN TEXT
  // ==========================================================

  const speechText =
    useMemo(
      () =>
        cleanTextForSpeech(
          text
        ),
      [text]
    );


  // ==========================================================
  // LOAD AVAILABLE VOICES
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


      if (
        available.length > 0
      ) {
        setSelectedVoice(
          (current) => {

            if (
              current &&
              available.some(
                (voice) =>
                  voice.name ===
                  current
              )
            ) {
              return current;
            }


            const englishVoice =
              available.find(
                (voice) =>
                  voice.lang
                    ?.toLowerCase()
                    .startsWith("en")
              );


            return (
              englishVoice?.name ||
              available[0]?.name ||
              ""
            );
          }
        );
      }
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
  // CLEANUP ON UNMOUNT
  // ==========================================================

  useEffect(() => {

    return () => {
      if (
        typeof window !==
          "undefined" &&
        "speechSynthesis" in
          window
      ) {
        window.speechSynthesis
          .cancel();
      }
    };

  }, []);


  // ==========================================================
  // RESPONSE CHANGED
  // ==========================================================

  useEffect(() => {
    if (!supported) {
      return;
    }


    window.speechSynthesis
      .cancel();


    utteranceRef.current =
      null;


    setStatus(
      "idle"
    );

  }, [
    speechText,
    supported,
  ]);


  // ==========================================================
  // CREATE SPEECH
  // ==========================================================

  const createUtterance = () => {

    if (
      !supported ||
      !speechText
    ) {
      return null;
    }


    const utterance =
      new SpeechSynthesisUtterance(
        speechText
      );


    const selected =
      voices.find(
        (voice) =>
          voice.name ===
          selectedVoice
      );


    if (selected) {
      utterance.voice =
        selected;

      utterance.lang =
        selected.lang;
    }


    utterance.rate =
      Number(rate);

    utterance.pitch =
      1;

    utterance.volume =
      1;


    utterance.onstart =
      () => {
        setStatus(
          "speaking"
        );
      };


    utterance.onpause =
      () => {
        setStatus(
          "paused"
        );
      };


    utterance.onresume =
      () => {
        setStatus(
          "speaking"
        );
      };


    utterance.onend =
      () => {
        utteranceRef.current =
          null;

        setStatus(
          "idle"
        );
      };


    utterance.onerror =
      (event) => {

        if (
          event.error !==
            "canceled" &&
          event.error !==
            "interrupted"
        ) {
          console.error(
            "Speech synthesis error:",
            event.error
          );
        }


        utteranceRef.current =
          null;

        setStatus(
          "idle"
        );
      };


    return utterance;
  };


  // ==========================================================
  // PLAY / RESUME
  // ==========================================================

  const handlePlay = () => {

    if (
      !supported ||
      !speechText
    ) {
      return;
    }


    if (
      status === "paused"
    ) {
      window.speechSynthesis
        .resume();

      setStatus(
        "speaking"
      );

      return;
    }


    window.speechSynthesis
      .cancel();


    const utterance =
      createUtterance();


    if (!utterance) {
      return;
    }


    utteranceRef.current =
      utterance;


    window.speechSynthesis
      .speak(
        utterance
      );
  };


  // ==========================================================
  // PAUSE
  // ==========================================================

  const handlePause = () => {

    if (
      !supported ||
      status !== "speaking"
    ) {
      return;
    }


    window.speechSynthesis
      .pause();


    setStatus(
      "paused"
    );
  };


  // ==========================================================
  // STOP
  // ==========================================================

  const handleStop = () => {

    if (!supported) {
      return;
    }


    window.speechSynthesis
      .cancel();


    utteranceRef.current =
      null;


    setStatus(
      "idle"
    );
  };


  // ==========================================================
  // RESTART
  // ==========================================================

  const handleRestart = () => {

    if (
      !supported ||
      !speechText
    ) {
      return;
    }


    window.speechSynthesis
      .cancel();


    utteranceRef.current =
      null;


    const utterance =
      createUtterance();


    if (!utterance) {
      return;
    }


    utteranceRef.current =
      utterance;


    window.speechSynthesis
      .speak(
        utterance
      );
  };


  // ==========================================================
  // VOICE CHANGE
  // ==========================================================

  const handleVoiceChange =
    (event) => {

      setSelectedVoice(
        event.target.value
      );


      if (
        status !== "idle"
      ) {
        handleStop();
      }
    };


  // ==========================================================
  // SPEED CHANGE
  // ==========================================================

  const handleRateChange =
    (event) => {

      setRate(
        Number(
          event.target.value
        )
      );


      if (
        status !== "idle"
      ) {
        handleStop();
      }
    };


  // ==========================================================
  // UNSUPPORTED
  // ==========================================================

  if (!supported) {
    return (

      <button
        type="button"
        disabled
        style={{
          ...styles.actionButton,
          ...styles.disabledButton,
        }}
        title={
          "Read Aloud is not supported by this browser"
        }
      >
        <span style={styles.icon}>
          🔇
        </span>

        Read Aloud
      </button>

    );
  }


  if (!speechText) {
    return (

      <button
        type="button"
        disabled
        style={{
          ...styles.actionButton,
          ...styles.disabledButton,
        }}
      >
        <span style={styles.icon}>
          🔊
        </span>

        Read Aloud
      </button>

    );
  }


  // ==========================================================
  // COMPACT ACTION BAR
  // ==========================================================

  return (

    <div
      style={
        styles.wrapper
      }
    >

      {/* ======================================================
          MAIN SPEECH BUTTON
      ====================================================== */}

      {status === "idle" && (

        <button
          type="button"
          onClick={
            handlePlay
          }
          style={
            styles.actionButton
          }
          title={
            "Read this response aloud"
          }
        >

          <span style={styles.icon}>
            🔊
          </span>

          Read Aloud

        </button>

      )}


      {status ===
        "speaking" && (

        <button
          type="button"
          onClick={
            handlePause
          }
          style={
            styles.activeButton
          }
          title="Pause speech"
        >

          <span style={styles.icon}>
            ⏸
          </span>

          Pause

        </button>

      )}


      {status ===
        "paused" && (

        <button
          type="button"
          onClick={
            handlePlay
          }
          style={
            styles.activeButton
          }
          title="Resume speech"
        >

          <span style={styles.icon}>
            ▶
          </span>

          Resume

        </button>

      )}


      {/* ======================================================
          SPEECH CONTROLS
      ====================================================== */}

      {status !== "idle" && (

        <button
          type="button"
          onClick={
            handleStop
          }
          style={
            styles.actionButton
          }
          title="Stop speech"
        >

          <span style={styles.icon}>
            ■
          </span>

          Stop

        </button>

      )}


      {status !== "idle" && (

        <button
          type="button"
          onClick={
            handleRestart
          }
          style={
            styles.iconButton
          }
          title={
            "Read again from beginning"
          }
        >
          ↻
        </button>

      )}


      {/* ======================================================
          SETTINGS BUTTON
      ====================================================== */}

      <button
        type="button"
        onClick={() =>
          setShowSettings(
            (current) =>
              !current
          )
        }
        style={
          styles.iconButton
        }
        title={
          "Read Aloud settings"
        }
        aria-expanded={
          showSettings
        }
      >
        ⚙
      </button>


      {/* ======================================================
          STATUS
      ====================================================== */}

      {status !== "idle" && (

        <div
          style={
            styles.status
          }
        >

          <span
            style={
              status ===
              "speaking"
                ? styles.speakingDot
                : styles.pausedDot
            }
          />

          {status ===
          "speaking"
            ? "Speaking"
            : "Paused"}

        </div>

      )}


      {/* ======================================================
          SETTINGS POPUP
      ====================================================== */}

      {showSettings && (

        <div
          style={
            compact
              ? styles.settingsPopup
              : styles.settingsPopup
          }
        >

          <div
            style={
              styles.settingsHeader
            }
          >

            <strong>
              Read Aloud
            </strong>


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
            >
              ×
            </button>

          </div>


          {/* VOICE */}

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


          {/* SPEED */}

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
              Reading Speed
            </span>


            <select
              value={rate}
              onChange={
                handleRateChange
              }
              style={
                styles.select
              }
            >

              <option value={0.5}>
                0.5× Very Slow
              </option>

              <option value={0.75}>
                0.75× Slow
              </option>

              <option value={1}>
                1× Normal
              </option>

              <option value={1.25}>
                1.25×
              </option>

              <option value={1.5}>
                1.5× Fast
              </option>

              <option value={1.75}>
                1.75×
              </option>

              <option value={2}>
                2× Very Fast
              </option>

            </select>

          </label>


          <div
            style={
              styles.settingsHint
            }
          >
            Voice availability depends on
            your browser and Windows
            installed voices.
          </div>

        </div>

      )}

    </div>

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

    flexWrap: "wrap",

    gap: "5px",
  },


  actionButton: {
    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "6px",

    minHeight: "34px",

    padding: "7px 10px",

    border:
      "1px solid transparent",

    borderRadius: "7px",

    background: "transparent",

    color: "#555555",

    fontFamily: "inherit",

    fontSize: "12px",

    fontWeight: "500",

    cursor: "pointer",

    whiteSpace: "nowrap",
  },


  activeButton: {
    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "6px",

    minHeight: "34px",

    padding: "7px 10px",

    border:
      "1px solid #bfe5da",

    borderRadius: "7px",

    background: "#eef8f5",

    color: "#08765c",

    fontFamily: "inherit",

    fontSize: "12px",

    fontWeight: "600",

    cursor: "pointer",

    whiteSpace: "nowrap",
  },


  iconButton: {
    width: "34px",

    height: "34px",

    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    padding: 0,

    border:
      "1px solid transparent",

    borderRadius: "7px",

    background: "transparent",

    color: "#666666",

    fontFamily: "inherit",

    fontSize: "14px",

    cursor: "pointer",
  },


  icon: {
    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    minWidth: "14px",

    fontSize: "13px",

    lineHeight: 1,
  },


  disabledButton: {
    opacity: 0.45,

    cursor: "not-allowed",
  },


  status: {
    display: "inline-flex",

    alignItems: "center",

    gap: "5px",

    padding: "4px 7px",

    borderRadius: "999px",

    background: "#f5f5f5",

    color: "#777777",

    fontSize: "9px",

    fontWeight: "600",
  },


  speakingDot: {
    width: "6px",

    height: "6px",

    borderRadius: "50%",

    background: "#10a37f",
  },


  pausedDot: {
    width: "6px",

    height: "6px",

    borderRadius: "50%",

    background: "#d49a00",
  },


  settingsPopup: {
    position: "absolute",

    right: 0,

    bottom: "calc(100% + 8px)",

    zIndex: 2000,

    width: "290px",

    padding: "12px",

    boxSizing: "border-box",

    border:
      "1px solid #e2e2e2",

    borderRadius: "12px",

    background: "#ffffff",

    boxShadow:
      "0 12px 35px rgba(0, 0, 0, 0.14)",
  },


  settingsHeader: {
    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    marginBottom: "12px",

    color: "#202123",

    fontSize: "12px",
  },


  closeButton: {
    width: "26px",

    height: "26px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    border: "none",

    borderRadius: "6px",

    background: "transparent",

    color: "#777777",

    fontSize: "18px",

    cursor: "pointer",
  },


  field: {
    display: "flex",

    flexDirection: "column",

    gap: "5px",

    marginBottom: "10px",
  },


  fieldLabel: {
    color: "#777777",

    fontSize: "9px",

    fontWeight: "700",

    letterSpacing: "0.04em",

    textTransform: "uppercase",
  },


  select: {
    width: "100%",

    height: "35px",

    padding: "0 8px",

    boxSizing: "border-box",

    border:
      "1px solid #dddddd",

    borderRadius: "7px",

    background: "#ffffff",

    color: "#333333",

    fontFamily: "inherit",

    fontSize: "10px",

    outline: "none",
  },


  settingsHint: {
    marginTop: "2px",

    color: "#999999",

    fontSize: "9px",

    lineHeight: 1.5,
  },

};


export default ReadAloud;