import {



  useEffect,



  useRef,



  useState,



} from "react";











// ============================================================



// IMAGE CREATOR



// ============================================================



//



// STEP 1:



// Frontend Image Creator UI



//



// FEATURES:



//



// - Image prompt



// - Style selection



// - Aspect ratio selection



// - Generate button



// - Loading state



// - Error handling



// - Image preview



// - Download image



// - Regenerate



// - Clear



// - ESC closes modal



//



// BACKEND:



//



// The component expects:



//



// POST /generate-image



//



// Body:



// {



//   prompt: "...",



//   style: "realistic",



//   aspect_ratio: "1:1"



// }



//



// Expected response:



//



// {



//   image_url: "..."



// }



//



// We will build/connect that endpoint next.



//



// ============================================================











// ============================================================



// STYLE OPTIONS



// ============================================================







const STYLE_OPTIONS = [



  {



    value: "auto",



    label: "Auto",



    icon: "✨",



  },



  {



    value: "realistic",



    label: "Realistic",



    icon: "📷",



  },



  {



    value: "digital-art",



    label: "Digital Art",



    icon: "🎨",



  },



  {



    value: "illustration",



    label: "Illustration",



    icon: "✏️",



  },



  {



    value: "anime",



    label: "Anime",



    icon: "🌸",



  },



  {



    value: "3d",



    label: "3D",



    icon: "🧊",



  },



];











// ============================================================



// ASPECT RATIOS



// ============================================================







const ASPECT_RATIO_OPTIONS = [



  {



    value: "1:1",



    label: "Square",



    description: "1:1",



  },



  {



    value: "16:9",



    label: "Landscape",



    description: "16:9",



  },



  {



    value: "9:16",



    label: "Portrait",



    description: "9:16",



  },



  {



    value: "4:3",



    label: "Standard",



    description: "4:3",



  },



];











// ============================================================



// COMPONENT



// ============================================================







// ============================================================

// AUTH TOKEN

// ============================================================



function getAuthToken() {

  const storageKeys = [

    "access_token",

    "accessToken",

    "token",

    "authToken",

  ];



  for (const key of storageKeys) {

    const localValue = window.localStorage.getItem(key);



    if (localValue) {

      return localValue;

    }



    const sessionValue = window.sessionStorage.getItem(key);



    if (sessionValue) {

      return sessionValue;

    }

  }



  return "";

}





function ImageCreator({



  open = false,



  onClose,



  apiBaseUrl = "http\://127.0.0.1:8000",

  accessToken = "",

}) {



  // ==========================================================



  // STATE



  // ==========================================================







  const [



    prompt,



    setPrompt,



  ] = useState("");











  const [



    style,



    setStyle,



  ] = useState("auto");











  const [



    aspectRatio,



    setAspectRatio,



  ] = useState("1:1");











  const [



    imageUrl,



    setImageUrl,



  ] = useState("");











  const [



    loading,



    setLoading,



  ] = useState(false);











  const [



    error,



    setError,



  ] = useState("");











  // ==========================================================



  // REFS



  // ==========================================================







  const textareaRef =



    useRef(null);











  // ==========================================================



  // FOCUS PROMPT WHEN OPENED



  // ==========================================================







  useEffect(() => {



    if (!open) {



      return;



    }











    const timer =



      window.setTimeout(



        () => {



          textareaRef.current



            ?.focus();



        },



        100



      );











    return () => {



      window.clearTimeout(



        timer



      );



    };



  }, [open]);











  // ==========================================================



  // ESCAPE KEY



  // ==========================================================







  useEffect(() => {



    if (!open) {



      return undefined;



    }











    const handleKeyDown = (



      event



    ) => {



      if (



        event.key ===



        "Escape"



      ) {



        if (!loading) {



          onClose?.();



        }



      }



    };











    window.addEventListener(



      "keydown",



      handleKeyDown



    );











    return () => {



      window.removeEventListener(



        "keydown",



        handleKeyDown



      );



    };



  }, [



    open,



    loading,



    onClose,



  ]);











  // ==========================================================



  // PREVENT BACKGROUND SCROLL



  // ==========================================================







  useEffect(() => {



    if (!open) {



      return undefined;



    }











    const previousOverflow =



      document.body.style.overflow;











    document.body.style.overflow =



      "hidden";











    return () => {



      document.body.style.overflow =



        previousOverflow;



    };



  }, [open]);











  // ==========================================================



  // GENERATE IMAGE



  // ==========================================================







  const generateImage =



    async () => {



      const cleanPrompt =



        prompt.trim();











      if (!cleanPrompt) {



        setError(



          "Enter a description for the image."



        );







        textareaRef.current



          ?.focus();







        return;



      }











      if (loading) {



        return;



      }











      setLoading(true);







      setError("");











      try {



        const token =

          accessToken ||

          getAuthToken();



        if (!token) {

          throw new Error(

            "Your login session was not found. Please sign in again."

          );

        }



        const response =



          await fetch(



            `${apiBaseUrl}/generate-image`,



            {



              method: "POST",







              headers: {



                "Content-Type":



                  "application/json",



                Authorization:

                  `Bearer ${token}`,



              },







              body: JSON.stringify({



                prompt:



                  cleanPrompt,







                style,







                aspect_ratio:



                  aspectRatio,



              }),



            }



          );











        let data = {};











        try {



          data =



            await response.json();



        } catch {



          data = {};



        }











        if (!response.ok) {



          if (response.status === 401) {

            throw new Error(

              "Your session has expired or is invalid. Please sign in again."

            );

          }



          if (response.status === 403) {

            throw new Error(

              data?.detail ||

              "You do not have permission to generate images."

            );

          }



          if (response.status === 429) {

            throw new Error(

              data?.detail ||

              "Image generation limit reached. Please try again later."

            );

          }



          throw new Error(



            data?.detail ||



            data?.message ||



            "Image generation failed."



          );



        }











        const generatedUrl =



          data?.image_url ||



          data?.url ||



          data?.image;











        if (!generatedUrl) {



          throw new Error(



            "The server did not return an image."



          );



        }











        // Build a browser-safe preview URL.
        const previewUrl =
          generatedUrl.startsWith("http://") ||
          generatedUrl.startsWith("https://") ||
          generatedUrl.startsWith("data:") ||
          generatedUrl.startsWith("blob:")
            ? generatedUrl
            : `${apiBaseUrl.replace(/\/+$/, "")}${
                generatedUrl.startsWith("/")
                  ? generatedUrl
                  : `/${generatedUrl}`
              }`;

        setImageUrl(previewUrl);







      } catch (requestError) {



        console.error(



          "Image generation error:",



          requestError



        );











        if (



          requestError instanceof



            TypeError &&



          String(



            requestError.message



          )



            .toLowerCase()



            .includes("fetch")



        ) {



          setError(



            "Could not connect to the image generation service. Make sure the backend is running."



          );



        } else {



          setError(



            requestError?.message ||



            "Unable to generate the image."



          );



        }







      } finally {



        setLoading(false);



      }



    };











  // ==========================================================



  // TEXTAREA KEYBOARD



  // ==========================================================







  const handlePromptKeyDown = (



    event



  ) => {



    if (



      event.key ===



        "Enter" &&



      (event.ctrlKey ||



        event.metaKey)



    ) {



      event.preventDefault();







      generateImage();



    }



  };











  // ==========================================================



  // CLEAR



  // ==========================================================







  const clearCreator = () => {



    if (loading) {



      return;



    }











    setPrompt("");







    setStyle("auto");







    setAspectRatio("1:1");







    setImageUrl("");







    setError("");











    window.setTimeout(



      () => {



        textareaRef.current



          ?.focus();



      },



      0



    );



  };











  // ==========================================================



  // DOWNLOAD



  // ==========================================================







  const downloadImage =



    async () => {



      if (!imageUrl) {



        return;



      }











      try {



        const response =



          await fetch(



            imageUrl



          );











        if (!response.ok) {



          throw new Error(



            "Unable to download image."



          );



        }











        const blob =



          await response.blob();











        const objectUrl =



          URL.createObjectURL(



            blob



          );











        const link =



          document.createElement(



            "a"



          );











        link.href =



          objectUrl;







        link.download =



          `ai-image-${Date.now()}.png`;











        document.body.appendChild(



          link



        );











        link.click();







        link.remove();











        URL.revokeObjectURL(



          objectUrl



        );







      } catch (downloadError) {



        console.error(



          "Image download error:",



          downloadError



        );











        // Some external image providers



        // block fetch because of CORS.



        // Opening the image still allows



        // the user to save it manually.







        window.open(



          imageUrl,



          "_blank",



          "noopener,noreferrer"



        );



      }



    };











  // ==========================================================



  // BACKDROP CLICK



  // ==========================================================







  const handleBackdropClick = (



    event



  ) => {



    if (



      event.target ===



        event.currentTarget &&



      !loading



    ) {



      onClose?.();



    }



  };











  // ==========================================================



  // CLOSED



  // ==========================================================







  if (!open) {



    return null;



  }











  // ==========================================================



  // RENDER



  // ==========================================================







  return (



    <div



      style={



        styles.backdrop



      }



      onMouseDown={



        handleBackdropClick



      }



    >







      <div



        style={



          styles.modal



        }



        role="dialog"



        aria-modal="true"



        aria-labelledby="image-creator-title"



      >







        {/* ====================================================



            HEADER



        ==================================================== */}







        <div



          style={



            styles.header



          }



        >







          <div



            style={



              styles.headerLeft



            }



          >







            <div



              style={



                styles.logo



              }



            >



              <SparkleIcon />



            </div>











            <div>







              <h2



                id="image-creator-title"



                style={



                  styles.title



                }



              >



                Create image



              </h2>











              <p



                style={



                  styles.subtitle



                }



              >



                Turn your idea into an AI-generated image.



              </p>







            </div>







          </div>











          <button



            type="button"



            onClick={() =>



              onClose?.()



            }



            disabled={



              loading



            }



            style={{



              ...styles.closeButton,







              ...(loading



                ? styles.disabled



                : {}),



            }}



            title="Close"



            aria-label="Close image creator"



          >



            <CloseIcon />



          </button>







        </div>











        {/* ====================================================



            BODY



        ==================================================== */}







        <div



          style={



            styles.body



          }



        >







          {/* ==================================================



              LEFT SIDE



          ================================================== */}







          <div



            style={



              styles.controlsPanel



            }



          >







            {/* ================================================



                PROMPT



            ================================================ */}







            <div



              style={



                styles.section



              }



            >







              <div



                style={



                  styles.sectionHeader



                }



              >







                <label



                  htmlFor="image-creator-prompt"



                  style={



                    styles.sectionTitle



                  }



                >



                  Describe your image



                </label>











                <span



                  style={



                    styles.characterCount



                  }



                >



                  {prompt.length}/2000



                </span>







              </div>











              <textarea



                id="image-creator-prompt"







                ref={



                  textareaRef



                }







                value={



                  prompt



                }







                onChange={



                  (event) => {



                    if (



                      event.target



                        .value.length <=



                      2000



                    ) {



                      setPrompt(



                        event.target.value



                      );



                    }







                    if (error) {



                      setError("");



                    }



                  }



                }







                onKeyDown={



                  handlePromptKeyDown



                }







                disabled={



                  loading



                }







                placeholder="Example: A futuristic city at sunset with flying cars, cinematic lighting, highly detailed..."







                style={



                  styles.textarea



                }



              />











              <div



                style={



                  styles.promptHint



                }



              >



                Ctrl + Enter to generate



              </div>







            </div>











            {/* ================================================



                STYLE



            ================================================ */}







            <div



              style={



                styles.section



              }



            >







              <div



                style={



                  styles.sectionTitle



                }



              >



                Style



              </div>











              <div



                style={



                  styles.styleGrid



                }



              >







                {STYLE_OPTIONS.map(



                  (option) => {



                    const selected =



                      style ===



                      option.value;











                    return (



                      <button



                        key={



                          option.value



                        }







                        type="button"







                        onClick={() =>



                          setStyle(



                            option.value



                          )



                        }







                        disabled={



                          loading



                        }







                        style={{



                          ...styles.styleButton,







                          ...(selected



                            ? styles.styleButtonSelected



                            : {}),







                          ...(loading



                            ? styles.disabled



                            : {}),



                        }}



                      >







                        <span



                          style={



                            styles.styleIcon



                          }



                        >



                          {option.icon}



                        </span>











                        <span>



                          {option.label}



                        </span>







                      </button>



                    );



                  }



                )}







              </div>







            </div>











            {/* ================================================



                ASPECT RATIO



            ================================================ */}







            <div



              style={



                styles.section



              }



            >







              <div



                style={



                  styles.sectionTitle



                }



              >



                Aspect ratio



              </div>











              <div



                style={



                  styles.ratioGrid



                }



              >







                {ASPECT_RATIO_OPTIONS.map(



                  (option) => {



                    const selected =



                      aspectRatio ===



                      option.value;











                    return (



                      <button



                        key={



                          option.value



                        }







                        type="button"







                        onClick={() =>



                          setAspectRatio(



                            option.value



                          )



                        }







                        disabled={



                          loading



                        }







                        style={{



                          ...styles.ratioButton,







                          ...(selected



                            ? styles.ratioButtonSelected



                            : {}),







                          ...(loading



                            ? styles.disabled



                            : {}),



                        }}



                      >







                        <RatioIcon



                          ratio={



                            option.value



                          }



                        />











                        <span



                          style={



                            styles.ratioLabel



                          }



                        >



                          {option.label}



                        </span>











                        <span



                          style={



                            styles.ratioDescription



                          }



                        >



                          {



                            option.description



                          }



                        </span>







                      </button>



                    );



                  }



                )}







              </div>







            </div>











            {/* ================================================



                ERROR



            ================================================ */}







            {error && (







              <div



                style={



                  styles.errorBox



                }



              >







                <span



                  style={



                    styles.errorIcon



                  }



                >



                  !



                </span>











                <span>



                  {error}



                </span>







              </div>







            )}











            {/* ================================================



                ACTIONS



            ================================================ */}







            <div



              style={



                styles.actions



              }



            >







              <button



                type="button"







                onClick={



                  clearCreator



                }







                disabled={



                  loading



                }







                style={{



                  ...styles.secondaryButton,







                  ...(loading



                    ? styles.disabled



                    : {}),



                }}



              >



                Clear



              </button>











              <button



                type="button"







                onClick={



                  generateImage



                }







                disabled={



                  loading ||



                  !prompt.trim()



                }







                style={{



                  ...styles.generateButton,







                  ...(



                    loading ||



                    !prompt.trim()



                      ? styles.generateButtonDisabled



                      : {}



                  ),



                }}



              >







                {loading ? (







                  <>



                    <Spinner />







                    Generating...



                  </>







                ) : (







                  <>



                    <SparkleIcon />







                    {imageUrl



                      ? "Regenerate"



                      : "Generate image"}



                  </>







                )}







              </button>







            </div>







          </div>











          {/* ==================================================



              PREVIEW SIDE



          ================================================== */}







          <div



            style={



              styles.previewPanel



            }



          >







            <div



              style={



                styles.previewHeader



              }



            >







              <div>







                <div



                  style={



                    styles.previewTitle



                  }



                >



                  Preview



                </div>











                <div



                  style={



                    styles.previewSubtitle



                  }



                >



                  Your generated image will appear here



                </div>







              </div>











              {imageUrl && (



                <button



                  type="button"



                  onClick={



                    downloadImage



                  }



                  style={



                    styles.downloadButton



                  }



                >



                  <DownloadIcon />







                  Download



                </button>



              )}







            </div>











            {/* ================================================



                PREVIEW



            ================================================ */}







            <div



              style={



                styles.previewArea



              }



            >







              {loading ? (







                <div



                  style={



                    styles.loadingState



                  }



                >







                  <div



                    style={



                      styles.loadingIcon



                    }



                  >



                    <SparkleIcon />



                  </div>











                  <div



                    style={



                      styles.loadingTitle



                    }



                  >



                    Creating your image



                  </div>











                  <div



                    style={



                      styles.loadingDescription



                    }



                  >



                    AI is turning your prompt into an image...



                  </div>











                  <div



                    style={



                      styles.progressTrack



                    }



                  >



                    <div



                      style={



                        styles.progressBar



                      }



                    />



                  </div>







                </div>







              ) : imageUrl ? (







                <div



                  style={



                    styles.imageContainer



                  }



                >







                  <img



                    src={



                      imageUrl



                    }







                    alt={



                      prompt ||



                      "AI generated"



                    }







                    style={



                      styles.generatedImage



                    }



                  onLoad={(event) => {
                      event.currentTarget.style.display = "block";
                      console.log("Preview image loaded:", imageUrl);
                    }}
                    onError={(event) => {
                      console.error("Preview image failed:", imageUrl);
                      event.currentTarget.style.display = "none";
                      setError(
                        "The image was generated, but the preview could not be loaded."
                      );
                    }}
                  />











                  <div



                    style={



                      styles.imageOverlay



                    }



                  >







                    <button



                      type="button"



                      onClick={



                        downloadImage



                      }



                      style={



                        styles.overlayButton



                      }



                    >



                      <DownloadIcon />







                      Download



                    </button>







                  </div>







                </div>







              ) : (







                <div



                  style={



                    styles.emptyPreview



                  }



                >







                  <div



                    style={



                      styles.emptyIcon



                    }



                  >



                    <ImageIcon />



                  </div>











                  <div



                    style={



                      styles.emptyTitle



                    }



                  >



                    Create something amazing



                  </div>











                  <div



                    style={



                      styles.emptyDescription



                    }



                  >



                    Describe the image you want, choose a style and aspect ratio, then select Generate image.



                  </div>







                </div>







              )}







            </div>











            {/* ================================================



                GENERATED PROMPT



            ================================================ */}







            {imageUrl && (







              <div



                style={



                  styles.generatedInfo



                }



              >







                <div



                  style={



                    styles.generatedInfoLabel



                  }



                >



                  Prompt



                </div>











                <div



                  style={



                    styles.generatedPrompt



                  }



                >



                  {prompt}



                </div>











                <div



                  style={



                    styles.generatedMeta



                  }



                >







                  <span>



                    {



                      STYLE_OPTIONS.find(



                        (item) =>



                          item.value ===



                          style



                      )?.label ||



                      style



                    }



                  </span>











                  <span>



                    •



                  </span>











                  <span>



                    {aspectRatio}



                  </span>







                </div>







              </div>







            )}







          </div>







        </div>







      </div>







    </div>



  );



}











// ============================================================



// RATIO ICON



// ============================================================







function RatioIcon({



  ratio,



}) {



  let width = 22;



  let height = 22;











  if (ratio === "16:9") {



    width = 26;



    height = 15;



  }











  if (ratio === "9:16") {



    width = 15;



    height = 26;



  }











  if (ratio === "4:3") {



    width = 24;



    height = 18;



  }











  return (



    <span



      style={{



        ...styles.ratioIcon,







        width:



          `${width}px`,







        height:



          `${height}px`,



      }}



    />



  );



}











// ============================================================



// ICONS



// ============================================================







function SparkleIcon() {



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



      <path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3Z" />







      <path d="m19 15-.7 2.3L16 18l2.3.7L19 21l.7-2.3L22 18l-2.3-.7L19 15Z" />



    </svg>



  );



}











function CloseIcon() {



  return (



    <svg



      width="18"



      height="18"



      viewBox="0 0 24 24"



      fill="none"



      stroke="currentColor"



      strokeWidth="1.9"



      strokeLinecap="round"



      strokeLinejoin="round"



      aria-hidden="true"



    >



      <path d="M18 6 6 18" />







      <path d="m6 6 12 12" />



    </svg>



  );



}











function ImageIcon() {



  return (



    <svg



      width="28"



      height="28"



      viewBox="0 0 24 24"



      fill="none"



      stroke="currentColor"



      strokeWidth="1.5"



      strokeLinecap="round"



      strokeLinejoin="round"



      aria-hidden="true"



    >



      <rect



        x="3"



        y="3"



        width="18"



        height="18"



        rx="2"



      />







      <circle



        cx="8.5"



        cy="8.5"



        r="1.5"



      />







      <path d="m21 15-5-5L5 21" />



    </svg>



  );



}











function DownloadIcon() {



  return (



    <svg



      width="15"



      height="15"



      viewBox="0 0 24 24"



      fill="none"



      stroke="currentColor"



      strokeWidth="1.8"



      strokeLinecap="round"



      strokeLinejoin="round"



      aria-hidden="true"



    >



      <path d="M12 3v12" />







      <path d="m7 10 5 5 5-5" />







      <path d="M5 21h14" />



    </svg>



  );



}











function Spinner() {



  return (



    <span



      style={



        styles.spinner



      }



    />



  );



}











// ============================================================



// STYLES



// ============================================================







const styles = {



  backdrop: {



    position: "fixed",



    inset: 0,



    zIndex: 10000,







    display: "flex",



    alignItems: "center",



    justifyContent: "center",







    padding: "24px",







    boxSizing: "border-box",







    background:



      "rgba(0, 0, 0, 0.42)",







    backdropFilter:



      "blur(4px)",



  },











  modal: {



    width: "min(1000px, 100%)",



    maxHeight:



      "calc(100vh - 48px)",







    display: "flex",



    flexDirection: "column",







    overflow: "hidden",







    border:



      "1px solid #e2e2e2",







    borderRadius: "18px",







    background: "#ffffff",







    boxShadow:



      "0 24px 80px rgba(0,0,0,0.24)",



  },











  // ==========================================================



  // HEADER



  // ==========================================================







  header: {



    minHeight: "72px",







    display: "flex",



    alignItems: "center",



    justifyContent:



      "space-between",







    gap: "20px",







    padding: "14px 18px",







    boxSizing: "border-box",







    borderBottom:



      "1px solid #ececec",



  },











  headerLeft: {



    display: "flex",



    alignItems: "center",



    gap: "11px",



  },











  logo: {



    width: "39px",



    height: "39px",







    flexShrink: 0,







    display: "flex",



    alignItems: "center",



    justifyContent: "center",







    borderRadius: "11px",







    background:



      "#eef9f6",







    color:



      "#08765c",



  },











  title: {



    margin: 0,







    color:



      "#202123",







    fontSize: "16px",







    fontWeight: "700",



  },











  subtitle: {



    margin: "3px 0 0",







    color:



      "#888888",







    fontSize: "10px",



  },











  closeButton: {



    width: "34px",



    height: "34px",







    display: "flex",



    alignItems: "center",



    justifyContent: "center",







    padding: 0,







    border: "none",







    borderRadius: "9px",







    background:



      "#f5f5f5",







    color:



      "#555555",







    cursor: "pointer",



  },











  // ==========================================================



  // BODY



  // ==========================================================







  body: {



    minHeight: 0,







    display: "grid",







    gridTemplateColumns:



      "minmax(320px, 0.85fr) minmax(380px, 1.15fr)",







    overflowY: "auto",



  },











  // ==========================================================



  // CONTROLS



  // ==========================================================







  controlsPanel: {



    padding: "20px",







    borderRight:



      "1px solid #eeeeee",







    boxSizing: "border-box",



  },











  section: {



    marginBottom: "20px",



  },











  sectionHeader: {



    display: "flex",



    alignItems: "center",



    justifyContent:



      "space-between",







    gap: "10px",







    marginBottom: "7px",



  },











  sectionTitle: {



    color:



      "#3b3b3b",







    fontSize: "10px",







    fontWeight: "700",







    textTransform:



      "uppercase",







    letterSpacing:



      "0.04em",



  },











  characterCount: {



    color:



      "#aaaaaa",







    fontSize: "9px",



  },











  textarea: {



    width: "100%",



    minHeight: "125px",







    resize: "vertical",







    padding: "12px",







    boxSizing: "border-box",







    border:



      "1px solid #dedede",







    borderRadius: "10px",







    outline: "none",







    background:



      "#ffffff",







    color:



      "#303030",







    fontFamily:



      "inherit",







    fontSize: "12px",







    lineHeight: 1.55,



  },











  promptHint: {



    marginTop: "5px",







    color:



      "#aaaaaa",







    fontSize: "8px",







    textAlign: "right",



  },











  // ==========================================================



  // STYLE



  // ==========================================================







  styleGrid: {



    display: "grid",







    gridTemplateColumns:



      "repeat(3, 1fr)",







    gap: "7px",







    marginTop: "8px",



  },











  styleButton: {



    minHeight: "55px",







    display: "flex",



    flexDirection: "column",







    alignItems: "center",



    justifyContent: "center",







    gap: "4px",







    padding: "7px",







    border:



      "1px solid #e2e2e2",







    borderRadius: "9px",







    background:



      "#ffffff",







    color:



      "#555555",







    fontFamily:



      "inherit",







    fontSize: "9px",







    cursor: "pointer",



  },











  styleButtonSelected: {



    borderColor:



      "#8fcfc0",







    background:



      "#eef9f6",







    color:



      "#08765c",



  },











  styleIcon: {



    fontSize: "15px",



  },











  // ==========================================================



  // RATIO



  // ==========================================================







  ratioGrid: {



    display: "grid",







    gridTemplateColumns:



      "repeat(4, 1fr)",







    gap: "7px",







    marginTop: "8px",



  },











  ratioButton: {



    minHeight: "75px",







    display: "flex",



    flexDirection: "column",







    alignItems: "center",



    justifyContent: "center",







    gap: "4px",







    padding: "6px",







    border:



      "1px solid #e2e2e2",







    borderRadius: "9px",







    background:



      "#ffffff",







    color:



      "#555555",







    fontFamily:



      "inherit",







    cursor: "pointer",



  },











  ratioButtonSelected: {



    borderColor:



      "#8fcfc0",







    background:



      "#eef9f6",







    color:



      "#08765c",



  },











  ratioIcon: {



    display: "block",







    border:



      "1.5px solid currentColor",







    borderRadius: "3px",







    boxSizing:



      "border-box",



  },











  ratioLabel: {



    fontSize: "8px",







    fontWeight: "700",



  },











  ratioDescription: {



    color:



      "#999999",







    fontSize: "7px",



  },











  // ==========================================================



  // ERROR



  // ==========================================================







  errorBox: {



    display: "flex",







    alignItems:



      "flex-start",







    gap: "7px",







    marginBottom:



      "14px",







    padding: "9px",







    border:



      "1px solid #efcccc",







    borderRadius: "8px",







    background:



      "#fff5f5",







    color:



      "#a74646",







    fontSize: "9px",







    lineHeight: 1.45,



  },











  errorIcon: {



    width: "17px",



    height: "17px",







    flexShrink: 0,







    display: "flex",



    alignItems: "center",



    justifyContent: "center",







    borderRadius: "50%",







    background:



      "#d94a4a",







    color:



      "#ffffff",







    fontWeight: "700",



  },











  // ==========================================================



  // ACTIONS



  // ==========================================================







  actions: {



    display: "flex",







    alignItems: "center",







    justifyContent:



      "flex-end",







    gap: "8px",



  },











  secondaryButton: {



    minHeight: "38px",







    padding:



      "0 14px",







    border:



      "1px solid #dddddd",







    borderRadius: "9px",







    background:



      "#ffffff",







    color:



      "#555555",







    fontFamily:



      "inherit",







    fontSize: "10px",







    fontWeight: "600",







    cursor: "pointer",



  },











  generateButton: {



    minHeight: "38px",







    display: "inline-flex",







    alignItems: "center",



    justifyContent: "center",







    gap: "7px",







    padding:



      "0 15px",







    border: "none",







    borderRadius: "9px",







    background:



      "#10a37f",







    color:



      "#ffffff",







    fontFamily:



      "inherit",







    fontSize: "10px",







    fontWeight: "700",







    cursor: "pointer",



  },











  generateButtonDisabled: {



    opacity: 0.5,







    cursor:



      "not-allowed",



  },











  disabled: {



    opacity: 0.55,







    cursor:



      "not-allowed",



  },











  // ==========================================================



  // PREVIEW



  // ==========================================================







  previewPanel: {



    minWidth: 0,







    padding: "20px",







    boxSizing:



      "border-box",







    background:



      "#fafafa",



  },











  previewHeader: {



    display: "flex",







    alignItems: "center",







    justifyContent:



      "space-between",







    gap: "10px",







    marginBottom:



      "12px",



  },











  previewTitle: {



    color:



      "#333333",







    fontSize: "12px",







    fontWeight: "700",



  },











  previewSubtitle: {



    marginTop: "2px",







    color:



      "#999999",







    fontSize: "8px",



  },











  downloadButton: {



    minHeight: "32px",







    display: "inline-flex",







    alignItems: "center",



    justifyContent: "center",







    gap: "6px",







    padding:



      "0 10px",







    border:



      "1px solid #dddddd",







    borderRadius: "8px",







    background:



      "#ffffff",







    color:



      "#444444",







    fontFamily:



      "inherit",







    fontSize: "9px",







    fontWeight: "600",







    cursor: "pointer",



  },











  previewArea: {



    width: "100%",







    minHeight: "430px",







    display: "flex",







    alignItems: "center",







    justifyContent:



      "center",







    overflow: "hidden",







    boxSizing:



      "border-box",







    border:



      "1px dashed #d6d6d6",







    borderRadius: "13px",







    background:



      "#ffffff",



  },











  // ==========================================================



  // EMPTY



  // ==========================================================







  emptyPreview: {



    maxWidth: "280px",







    padding: "30px",







    textAlign: "center",



  },











  emptyIcon: {



    width: "55px",



    height: "55px",







    display: "flex",







    alignItems: "center",







    justifyContent:



      "center",







    margin:



      "0 auto 12px",







    borderRadius: "15px",







    background:



      "#f2f5f4",







    color:



      "#8a9995",



  },











  emptyTitle: {



    color:



      "#444444",







    fontSize: "12px",







    fontWeight: "700",



  },











  emptyDescription: {



    marginTop: "6px",







    color:



      "#999999",







    fontSize: "9px",







    lineHeight: 1.6,



  },











  // ==========================================================



  // LOADING



  // ==========================================================







  loadingState: {



    width: "270px",







    padding: "25px",







    textAlign: "center",



  },











  loadingIcon: {



    width: "50px",



    height: "50px",







    display: "flex",







    alignItems: "center",







    justifyContent:



      "center",







    margin:



      "0 auto 12px",







    borderRadius: "50%",







    background:



      "#eef9f6",







    color:



      "#10a37f",



  },











  loadingTitle: {



    color:



      "#333333",







    fontSize: "12px",







    fontWeight: "700",



  },











  loadingDescription: {



    marginTop: "5px",







    color:



      "#999999",







    fontSize: "9px",



  },











  progressTrack: {



    width: "100%",







    height: "4px",







    marginTop: "16px",







    overflow: "hidden",







    borderRadius: "4px",







    background:



      "#eeeeee",



  },











  progressBar: {



    width: "65%",







    height: "100%",







    borderRadius: "4px",







    background:



      "#10a37f",



  },











  // ==========================================================



  // IMAGE



  // ==========================================================







  imageContainer: {



    position: "relative",







    width: "100%",



    height: "100%",







    minHeight: "430px",







    display: "flex",







    alignItems: "center",







    justifyContent:



      "center",







    background:



      "#f2f2f2",



  },











  generatedImage: {



    display: "block",







    maxWidth: "100%",







    maxHeight: "620px",







    objectFit: "contain",



  },











  imageOverlay: {



    position: "absolute",







    right: "12px",







    bottom: "12px",







    display: "flex",







    gap: "6px",



  },











  overlayButton: {



    minHeight: "34px",







    display: "inline-flex",







    alignItems: "center",







    justifyContent:



      "center",







    gap: "6px",







    padding:



      "0 11px",







    border:



      "1px solid rgba(255,255,255,0.4)",







    borderRadius: "8px",







    background:



      "rgba(20,20,20,0.75)",







    color:



      "#ffffff",







    fontFamily:



      "inherit",







    fontSize: "9px",







    fontWeight: "600",







    cursor: "pointer",







    backdropFilter:



      "blur(5px)",



  },











  // ==========================================================



  // GENERATED INFORMATION



  // ==========================================================







  generatedInfo: {



    marginTop: "12px",







    padding: "10px",







    border:



      "1px solid #e5e5e5",







    borderRadius: "9px",







    background:



      "#ffffff",



  },











  generatedInfoLabel: {



    color:



      "#999999",







    fontSize: "8px",







    fontWeight: "700",







    textTransform:



      "uppercase",







    letterSpacing:



      "0.04em",



  },











  generatedPrompt: {



    marginTop: "4px",







    color:



      "#555555",







    fontSize: "9px",







    lineHeight: 1.5,







    overflowWrap:



      "anywhere",



  },











  generatedMeta: {



    display: "flex",







    alignItems: "center",







    gap: "5px",







    marginTop: "6px",







    color:



      "#999999",







    fontSize: "8px",



  },











  // ==========================================================



  // SPINNER



  // ==========================================================







  spinner: {



    width: "13px",



    height: "13px",







    display: "inline-block",







    border:



      "2px solid rgba(255,255,255,0.35)",







    borderTopColor:



      "#ffffff",







    borderRadius: "50%",



  },



};











export default ImageCreator;