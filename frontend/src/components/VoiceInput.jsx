import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";


// ============================================================
// LANGUAGE OPTIONS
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
// ERROR MESSAGES
// ============================================================

function getSpeechErrorMessage(error) {
  switch (error) {
    case "not-allowed":
      return "Microphone permission was denied. Please allow microphone access in your browser.";

    case "service-not-allowed":
      return "Speech recognition is blocked by your browser or system settings.";

    case "audio-capture":
      return "No microphone was detected. Check your microphone connection.";

    case "no-speech":
      return "No speech was detected. Please try again.";

    case "network":
      return "Speech recognition network error. Check your internet connection.";

    case "aborted":
      return "";

    case "language-not-supported":
      return "The selected speech recognition language is not supported.";

    default:
      return "Voice recognition could not start. Please try again.";
  }
}


// ============================================================
// VOICE INPUT COMPONENT
// ============================================================

function VoiceInput({
  onTranscript,
  disabled = false,
  defaultLanguage = "en-IN",
}) {
  const recognitionRef =
    useRef(null);

  const shouldRestartRef =
    useRef(false);

  const mountedRef =
    useRef(true);


  const [supported, setSupported] =
    useState(true);

  const [isListening, setIsListening] =
    useState(false);

  const [language, setLanguage] =
    useState(defaultLanguage);

  const [interimTranscript, setInterimTranscript] =
    useState("");

  const [error, setError] =
    useState("");

  const [showLanguageMenu, setShowLanguageMenu] =
    useState(false);


  // ==========================================================
  // CHECK SUPPORT
  // ==========================================================

  useEffect(() => {
    if (typeof window === "undefined") {
      setSupported(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    setSupported(
      Boolean(SpeechRecognition)
    );
  }, []);


  // ==========================================================
  // CREATE RECOGNITION INSTANCE
  // ==========================================================

  const createRecognition =
    useCallback(() => {
      if (typeof window === "undefined") {
        return null;
      }

      const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

      if (!SpeechRecognition) {
        setSupported(false);
        return null;
      }


      const recognition =
        new SpeechRecognition();


      // --------------------------------------------------------
      // SETTINGS
      // --------------------------------------------------------

      recognition.lang =
        language;

      recognition.continuous =
        true;

      recognition.interimResults =
        true;

      recognition.maxAlternatives =
        1;


      // --------------------------------------------------------
      // START
      // --------------------------------------------------------

      recognition.onstart =
        () => {
          if (!mountedRef.current) {
            return;
          }

          setIsListening(true);

          setError("");
        };


      // --------------------------------------------------------
      // RESULTS
      // --------------------------------------------------------

      recognition.onresult =
        (event) => {
          let finalText = "";
          let temporaryText = "";


          for (
            let index = event.resultIndex;
            index < event.results.length;
            index += 1
          ) {
            const result =
              event.results[index];

            const transcript =
              result[0]?.transcript || "";


            if (result.isFinal) {
              finalText += transcript;
            } else {
              temporaryText += transcript;
            }
          }


          if (mountedRef.current) {
            setInterimTranscript(
              temporaryText
            );
          }


          // Only send final recognized text
          // to Workspace.
          if (
            finalText.trim() &&
            typeof onTranscript === "function"
          ) {
            onTranscript(
              finalText.trim()
            );
          }
        };


      // --------------------------------------------------------
      // ERROR
      // --------------------------------------------------------

      recognition.onerror =
        (event) => {
          if (!mountedRef.current) {
            return;
          }


          const speechError =
            event.error || "unknown";


          // aborted is normal when Stop is clicked.
          if (speechError === "aborted") {
            return;
          }


          const message =
            getSpeechErrorMessage(
              speechError
            );


          if (message) {
            setError(message);
          }


          if (
            speechError === "not-allowed" ||
            speechError === "service-not-allowed" ||
            speechError === "audio-capture"
          ) {
            shouldRestartRef.current =
              false;

            setIsListening(false);
          }
        };


      // --------------------------------------------------------
      // END
      // --------------------------------------------------------

      recognition.onend =
        () => {
          if (!mountedRef.current) {
            return;
          }


          setInterimTranscript("");


          // Some browsers stop continuous recognition
          // automatically. Restart while user still
          // wants the microphone active.
          if (
            shouldRestartRef.current
          ) {
            window.setTimeout(
              () => {
                if (
                  !mountedRef.current ||
                  !shouldRestartRef.current
                ) {
                  return;
                }


                try {
                  recognition.start();
                } catch (startError) {
                  console.warn(
                    "Speech recognition restart failed:",
                    startError
                  );

                  shouldRestartRef.current =
                    false;

                  setIsListening(false);
                }
              },
              250
            );

            return;
          }


          setIsListening(false);
        };


      return recognition;
    }, [
      language,
      onTranscript,
    ]);


  // ==========================================================
  // START LISTENING
  // ==========================================================

  const startListening = () => {
    if (
      disabled ||
      !supported ||
      isListening
    ) {
      return;
    }


    setError("");

    setInterimTranscript("");


    // Stop an old recognition object.
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup errors.
      }

      recognitionRef.current =
        null;
    }


    const recognition =
      createRecognition();


    if (!recognition) {
      setError(
        "Speech recognition is not supported by this browser."
      );

      return;
    }


    recognitionRef.current =
      recognition;

    shouldRestartRef.current =
      true;


    try {
      recognition.start();
    } catch (startError) {
      console.error(
        "Unable to start speech recognition:",
        startError
      );


      shouldRestartRef.current =
        false;

      setIsListening(false);

      setError(
        "Unable to start the microphone. Please try again."
      );
    }
  };


  // ==========================================================
  // STOP LISTENING
  // ==========================================================

  const stopListening = () => {
    shouldRestartRef.current =
      false;


    const recognition =
      recognitionRef.current;


    if (recognition) {
      try {
        recognition.stop();
      } catch {
        try {
          recognition.abort();
        } catch {
          // Ignore cleanup errors.
        }
      }
    }


    setIsListening(false);

    setInterimTranscript("");
  };


  // ==========================================================
  // TOGGLE MICROPHONE
  // ==========================================================

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };


  // ==========================================================
  // CHANGE LANGUAGE
  // ==========================================================

  const handleLanguageChange =
    (newLanguage) => {
      const wasListening =
        isListening;


      if (wasListening) {
        stopListening();
      }


      setLanguage(
        newLanguage
      );

      setShowLanguageMenu(
        false
      );

      setError("");


      // User can click microphone again after
      // changing language. This avoids race
      // conditions with the browser recognition
      // engine.
    };


  // ==========================================================
  // CLOSE MENU WHEN CLICKING OUTSIDE
  // ==========================================================

  useEffect(() => {
    const handleWindowClick =
      () => {
        setShowLanguageMenu(false);
      };


    if (showLanguageMenu) {
      window.addEventListener(
        "click",
        handleWindowClick
      );
    }


    return () => {
      window.removeEventListener(
        "click",
        handleWindowClick
      );
    };
  }, [showLanguageMenu]);


  // ==========================================================
  // CLEANUP
  // ==========================================================

  useEffect(() => {
    mountedRef.current =
      true;


    return () => {
      mountedRef.current =
        false;

      shouldRestartRef.current =
        false;


      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors.
        }
      }


      recognitionRef.current =
        null;
    };
  }, []);


  // ==========================================================
  // CURRENT LANGUAGE
  // ==========================================================

  const currentLanguage =
    LANGUAGE_OPTIONS.find(
      (item) =>
        item.value === language
    ) ||
    LANGUAGE_OPTIONS[0];


  // ==========================================================
  // UNSUPPORTED BROWSER
  // ==========================================================

  if (!supported) {
    return (
      <div style={styles.wrapper}>
        <button
          type="button"
          disabled
          style={{
            ...styles.microphoneButton,
            ...styles.disabledButton,
          }}
          title="Voice input is not supported by this browser"
        >
          <MicrophoneIcon />

          <span style={styles.buttonText}>
            Voice
          </span>
        </button>
      </div>
    );
  }


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div style={styles.wrapper}>

      {/* ======================================================
          MICROPHONE
      ====================================================== */}

      <button
        type="button"
        onClick={
          toggleListening
        }
        disabled={
          disabled
        }
        style={{
          ...styles.microphoneButton,

          ...(isListening
            ? styles.listeningButton
            : {}),

          ...(disabled
            ? styles.disabledButton
            : {}),
        }}
        title={
          isListening
            ? "Stop voice input"
            : "Start voice input"
        }
        aria-label={
          isListening
            ? "Stop voice input"
            : "Start voice input"
        }
      >

        {isListening ? (
          <StopIcon />
        ) : (
          <MicrophoneIcon />
        )}


        <span
          style={
            styles.buttonText
          }
        >
          {isListening
            ? "Listening"
            : "Voice"}
        </span>


        {isListening && (
          <span
            style={
              styles.listeningIndicator
            }
          />
        )}

      </button>


      {/* ======================================================
          LANGUAGE BUTTON
      ====================================================== */}

      <div
        style={
          styles.languageContainer
        }
      >

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();

            setShowLanguageMenu(
              (current) =>
                !current
            );
          }}
          disabled={
            disabled
          }
          style={{
            ...styles.languageButton,

            ...(disabled
              ? styles.disabledButton
              : {}),
          }}
          title="Voice language"
        >

          <span>
            {
              currentLanguage.shortLabel
            }
          </span>

          <span
            style={
              styles.chevron
            }
          >
            ▾
          </span>

        </button>


        {/* ====================================================
            LANGUAGE MENU
        ==================================================== */}

        {showLanguageMenu && (

          <div
            style={
              styles.languageMenu
            }
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div
              style={
                styles.languageMenuTitle
              }
            >
              Voice Language
            </div>


            {LANGUAGE_OPTIONS.map(
              (item) => {

                const selected =
                  item.value ===
                  language;


                return (
                  <button
                    key={
                      item.value
                    }
                    type="button"
                    onClick={() =>
                      handleLanguageChange(
                        item.value
                      )
                    }
                    style={{
                      ...styles.languageMenuItem,

                      ...(selected
                        ? styles.selectedLanguage
                        : {}),
                    }}
                  >

                    <span
                      style={
                        styles.languageCode
                      }
                    >
                      {
                        item.shortLabel
                      }
                    </span>


                    <span>
                      {item.label}
                    </span>


                    {selected && (
                      <span
                        style={
                          styles.checkMark
                        }
                      >
                        ✓
                      </span>
                    )}

                  </button>
                );
              }
            )}

          </div>

        )}

      </div>


      {/* ======================================================
          LISTENING POPUP
      ====================================================== */}

      {isListening && (

        <div
          style={
            styles.listeningPopup
          }
        >

          <div
            style={
              styles.listeningHeader
            }
          >

            <div
              style={
                styles.waveContainer
              }
            >
              <span
                style={{
                  ...styles.waveBar,
                  height: "9px",
                }}
              />

              <span
                style={{
                  ...styles.waveBar,
                  height: "16px",
                }}
              />

              <span
                style={{
                  ...styles.waveBar,
                  height: "12px",
                }}
              />

              <span
                style={{
                  ...styles.waveBar,
                  height: "19px",
                }}
              />

              <span
                style={{
                  ...styles.waveBar,
                  height: "10px",
                }}
              />
            </div>


            <div>
              <div
                style={
                  styles.listeningTitle
                }
              >
                Listening...
              </div>

              <div
                style={
                  styles.listeningLanguage
                }
              >
                {
                  currentLanguage.label
                }
              </div>
            </div>

          </div>


          {interimTranscript ? (

            <div
              style={
                styles.interimText
              }
            >
              "
              {
                interimTranscript
              }
              "
            </div>

          ) : (

            <div
              style={
                styles.speakHint
              }
            >
              Start speaking. Your
              words will appear in the
              chat box.
            </div>

          )}


          <button
            type="button"
            onClick={
              stopListening
            }
            style={
              styles.stopButton
            }
          >
            <StopIcon />

            Stop
          </button>

        </div>

      )}


      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (

        <div
          style={
            styles.errorPopup
          }
        >

          <div
            style={
              styles.errorIcon
            }
          >
            !
          </div>


          <div
            style={
              styles.errorContent
            }
          >

            <strong>
              Voice Input
            </strong>

            <span>
              {error}
            </span>

          </div>


          <button
            type="button"
            onClick={() =>
              setError("")
            }
            style={
              styles.closeButton
            }
            aria-label="Close"
          >
            ×
          </button>

        </div>

      )}

    </div>
  );
}


// ============================================================
// MICROPHONE ICON
// ============================================================

function MicrophoneIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect
        x="9"
        y="2"
        width="6"
        height="12"
        rx="3"
      />

      <path d="M5 10a7 7 0 0 0 14 0" />

      <path d="M12 17v5" />

      <path d="M8 22h8" />
    </svg>
  );
}


// ============================================================
// STOP ICON
// ============================================================

function StopIcon() {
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
        y="6"
        width="12"
        height="12"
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

    gap: "4px",
  },


  // ==========================================================
  // MICROPHONE BUTTON
  // ==========================================================

  microphoneButton: {
    minHeight: "38px",

    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "6px",

    padding: "8px 11px",

    border:
      "1px solid #dedede",

    borderRadius: "10px",

    background: "#ffffff",

    color: "#444444",

    fontFamily: "inherit",

    fontSize: "12px",

    fontWeight: "600",

    cursor: "pointer",

    transition:
      "all 0.15s ease",

    whiteSpace: "nowrap",
  },


  listeningButton: {
    border:
      "1px solid #efb8b8",

    background:
      "#fff3f3",

    color:
      "#c93434",
  },


  disabledButton: {
    opacity: 0.45,

    cursor: "not-allowed",
  },


  buttonText: {
    display: "inline-block",
  },


  listeningIndicator: {
    width: "7px",

    height: "7px",

    borderRadius: "50%",

    background:
      "#e34848",

    boxShadow:
      "0 0 0 3px rgba(227,72,72,0.12)",
  },


  // ==========================================================
  // LANGUAGE
  // ==========================================================

  languageContainer: {
    position: "relative",
  },


  languageButton: {
    minWidth: "48px",

    height: "38px",

    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "4px",

    padding: "0 8px",

    border:
      "1px solid #dedede",

    borderRadius: "10px",

    background: "#ffffff",

    color: "#666666",

    fontFamily: "inherit",

    fontSize: "10px",

    fontWeight: "700",

    cursor: "pointer",
  },


  chevron: {
    fontSize: "8px",

    color: "#999999",
  },


  languageMenu: {
    position: "absolute",

    right: 0,

    bottom:
      "calc(100% + 8px)",

    zIndex: 3000,

    width: "180px",

    padding: "6px",

    border:
      "1px solid #e2e2e2",

    borderRadius: "11px",

    background:
      "#ffffff",

    boxShadow:
      "0 12px 35px rgba(0,0,0,0.14)",
  },


  languageMenuTitle: {
    padding: "6px 8px 8px",

    color: "#999999",

    fontSize: "9px",

    fontWeight: "700",

    textTransform:
      "uppercase",

    letterSpacing:
      "0.05em",
  },


  languageMenuItem: {
    width: "100%",

    display: "flex",

    alignItems: "center",

    gap: "8px",

    padding: "9px 8px",

    border: "none",

    borderRadius: "7px",

    background:
      "transparent",

    color: "#333333",

    fontFamily: "inherit",

    fontSize: "11px",

    textAlign: "left",

    cursor: "pointer",
  },


  selectedLanguage: {
    background:
      "#f3f8f6",

    color:
      "#08765c",
  },


  languageCode: {
    minWidth: "27px",

    padding: "3px 4px",

    borderRadius: "4px",

    background:
      "#f1f1f1",

    color: "#666666",

    fontSize: "8px",

    fontWeight: "800",

    textAlign: "center",
  },


  checkMark: {
    marginLeft: "auto",

    color:
      "#10a37f",

    fontWeight: "800",
  },


  // ==========================================================
  // LISTENING POPUP
  // ==========================================================

  listeningPopup: {
    position: "absolute",

    right: 0,

    bottom:
      "calc(100% + 12px)",

    zIndex: 2900,

    width: "280px",

    padding: "14px",

    boxSizing:
      "border-box",

    border:
      "1px solid #e5e5e5",

    borderRadius: "14px",

    background:
      "#ffffff",

    boxShadow:
      "0 14px 40px rgba(0,0,0,0.15)",
  },


  listeningHeader: {
    display: "flex",

    alignItems: "center",

    gap: "11px",
  },


  listeningTitle: {
    color: "#202123",

    fontSize: "13px",

    fontWeight: "700",
  },


  listeningLanguage: {
    marginTop: "2px",

    color: "#888888",

    fontSize: "9px",
  },


  waveContainer: {
    width: "42px",

    height: "30px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "3px",

    borderRadius: "9px",

    background:
      "#fff0f0",
  },


  waveBar: {
    width: "3px",

    borderRadius: "4px",

    background:
      "#e34848",
  },


  interimText: {
    marginTop: "12px",

    padding: "10px",

    maxHeight: "80px",

    overflowY: "auto",

    borderRadius: "8px",

    background:
      "#f7f7f8",

    color: "#555555",

    fontSize: "11px",

    lineHeight: 1.5,

    fontStyle: "italic",

    overflowWrap:
      "anywhere",
  },


  speakHint: {
    marginTop: "12px",

    color: "#888888",

    fontSize: "10px",

    lineHeight: 1.5,
  },


  stopButton: {
    width: "100%",

    marginTop: "12px",

    minHeight: "34px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    gap: "6px",

    border:
      "1px solid #efc1c1",

    borderRadius: "8px",

    background:
      "#fff5f5",

    color:
      "#c93434",

    fontFamily: "inherit",

    fontSize: "11px",

    fontWeight: "700",

    cursor: "pointer",
  },


  // ==========================================================
  // ERROR
  // ==========================================================

  errorPopup: {
    position: "absolute",

    right: 0,

    bottom:
      "calc(100% + 10px)",

    zIndex: 3100,

    width: "300px",

    display: "flex",

    alignItems:
      "flex-start",

    gap: "9px",

    padding: "11px",

    boxSizing:
      "border-box",

    border:
      "1px solid #f1c6c6",

    borderRadius: "10px",

    background:
      "#fff7f7",

    boxShadow:
      "0 10px 30px rgba(0,0,0,0.12)",
  },


  errorIcon: {
    width: "20px",

    height: "20px",

    flexShrink: 0,

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    borderRadius: "50%",

    background:
      "#d94747",

    color: "#ffffff",

    fontSize: "11px",

    fontWeight: "800",
  },


  errorContent: {
    flex: 1,

    display: "flex",

    flexDirection:
      "column",

    gap: "3px",

    color: "#6d3434",

    fontSize: "10px",

    lineHeight: 1.45,
  },


  closeButton: {
    width: "22px",

    height: "22px",

    flexShrink: 0,

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    padding: 0,

    border: "none",

    background:
      "transparent",

    color: "#9a6b6b",

    fontSize: "16px",

    cursor: "pointer",
  },

};


export default VoiceInput;