import React, {
  useEffect,
  useRef,
  useState,
} from "react";


/*
============================================================
CITATION PREVIEW

Displays a source preview when the user:
- hovers over a citation on desktop
- clicks/taps a citation
- presses Enter/Space while focused

Expected source:

{
  title: "Article title",
  url: "https://example.com/article",
  domain: "example.com",
  snippet: "Short description..."
}
============================================================
*/


// ============================================================
// HELPERS
// ============================================================

function getDomain(source) {
  if (source?.domain) {
    return source.domain;
  }

  if (!source?.url) {
    return "";
  }

  try {
    return new URL(
      source.url
    ).hostname.replace(
      /^www\./i,
      ""
    );
  } catch {
    return "";
  }
}


function isSafeUrl(url) {
  if (!url) {
    return false;
  }

  try {
    const parsed =
      new URL(url);

    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:"
    );
  } catch {
    return false;
  }
}


// ============================================================
// COMPONENT
// ============================================================

function CitationPreview({
  number,
  source,
}) {
  const [
    open,
    setOpen,
  ] = useState(false);

  const [
    hoverSupported,
    setHoverSupported,
  ] = useState(true);

  const wrapperRef =
    useRef(null);

  const closeTimerRef =
    useRef(null);


  const url =
    source?.url || "";

  const safeUrl =
    isSafeUrl(url)
      ? url
      : "";

  const domain =
    getDomain(source);

  const title =
    source?.title ||
    domain ||
    `Source ${number}`;

  const snippet =
    source?.snippet ||
    "";



  // ==========================================================
  // DETECT TOUCH / HOVER SUPPORT
  // ==========================================================

  useEffect(() => {
    if (
      typeof window ===
        "undefined" ||
      typeof window.matchMedia !==
        "function"
    ) {
      return undefined;
    }

    const media =
      window.matchMedia(
        "(hover: hover) and (pointer: fine)"
      );

    const update = () => {
      setHoverSupported(
        media.matches
      );
    };

    update();

    if (
      typeof media.addEventListener ===
      "function"
    ) {
      media.addEventListener(
        "change",
        update
      );

      return () => {
        media.removeEventListener(
          "change",
          update
        );
      };
    }

    media.addListener?.(
      update
    );

    return () => {
      media.removeListener?.(
        update
      );
    };
  }, []);



  // ==========================================================
  // OUTSIDE CLICK
  // ==========================================================

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleOutsideClick = (
      event
    ) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(
          event.target
        )
      ) {
        setOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "touchstart",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "touchstart",
        handleOutsideClick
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
        setOpen(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);



  // ==========================================================
  // TIMER CLEANUP
  // ==========================================================

  useEffect(() => {
    return () => {
      if (
        closeTimerRef.current
      ) {
        window.clearTimeout(
          closeTimerRef.current
        );
      }
    };
  }, []);



  // ==========================================================
  // OPEN / CLOSE
  // ==========================================================

  const openPreview = () => {
    if (
      closeTimerRef.current
    ) {
      window.clearTimeout(
        closeTimerRef.current
      );

      closeTimerRef.current =
        null;
    }

    setOpen(true);
  };


  const scheduleClose = () => {
    if (!hoverSupported) {
      return;
    }

    if (
      closeTimerRef.current
    ) {
      window.clearTimeout(
        closeTimerRef.current
      );
    }

    closeTimerRef.current =
      window.setTimeout(
        () => {
          setOpen(false);
        },
        180
      );
  };


  const togglePreview = (
    event
  ) => {
    event.preventDefault();
    event.stopPropagation();

    setOpen(
      (previous) =>
        !previous
    );
  };



  // ==========================================================
  // OPEN SOURCE
  // ==========================================================

  const handleOpenSource = (
    event
  ) => {
    event.stopPropagation();

    if (!safeUrl) {
      event.preventDefault();
      return;
    }

    setOpen(false);
  };



  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <span
      ref={wrapperRef}
      className="citation-preview-wrapper"
      onMouseEnter={
        hoverSupported
          ? openPreview
          : undefined
      }
      onMouseLeave={
        hoverSupported
          ? scheduleClose
          : undefined
      }
    >
      {/* ==============================================
          CITATION BUTTON
      ============================================== */}

      <button
        type="button"
        className="citation-preview-trigger"
        aria-label={
          `View source ${number}: ${title}`
        }
        aria-expanded={open}
        onClick={togglePreview}
        onFocus={
          hoverSupported
            ? openPreview
            : undefined
        }
      >
        {number}
      </button>


      {/* ==============================================
          PREVIEW CARD
      ============================================== */}

      {open && (
        <span
          className="citation-preview-card"
          role="dialog"
          aria-label={
            `Source ${number}`
          }
          onMouseEnter={
            hoverSupported
              ? openPreview
              : undefined
          }
          onMouseLeave={
            hoverSupported
              ? scheduleClose
              : undefined
          }
          onClick={
            (event) => {
              event.stopPropagation();
            }
          }
        >
          {/* HEADER */}

          <span className="citation-preview-header">
            <span className="citation-preview-number">
              [{number}]
            </span>

            <span className="citation-preview-source-label">
              Source
            </span>
          </span>


          {/* TITLE */}

          <span className="citation-preview-title">
            {title}
          </span>


          {/* DOMAIN */}

          {domain && (
            <span className="citation-preview-domain">
              🌐 {domain}
            </span>
          )}


          {/* SNIPPET */}

          {snippet && (
            <span className="citation-preview-snippet">
              {snippet}
            </span>
          )}


          {/* NO SNIPPET */}

          {!snippet && (
            <span className="citation-preview-no-snippet">
              No source preview is available.
            </span>
          )}


          {/* ACTION */}

          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="citation-preview-open"
              onClick={
                handleOpenSource
              }
            >
              Open source
              <span aria-hidden="true">
                ↗
              </span>
            </a>
          ) : (
            <span className="citation-preview-open citation-preview-open-disabled">
              Source URL unavailable
            </span>
          )}
        </span>
      )}


      {/* ==============================================
          STYLES
      ============================================== */}

      <style>
        {`
          .citation-preview-wrapper {
            position: relative;
            display: inline-flex;
            align-items: center;
            vertical-align: baseline;
          }


          /* ==========================================
             CITATION NUMBER
          ========================================== */

          .citation-preview-trigger {
            min-width: 20px;
            height: 20px;

            display: inline-flex;
            align-items: center;
            justify-content: center;

            padding: 0 5px;
            margin: 0 2px;

            border: 1px solid
              rgba(59, 130, 246, 0.28);

            border-radius: 999px;

            background:
              rgba(59, 130, 246, 0.10);

            color: rgb(37, 99, 235);

            font-family: inherit;
            font-size: 10px;
            font-weight: 750;
            line-height: 1;

            cursor: pointer;

            transition:
              background 150ms ease,
              border-color 150ms ease,
              transform 150ms ease,
              box-shadow 150ms ease;
          }


          .citation-preview-trigger:hover {
            background:
              rgba(59, 130, 246, 0.18);

            border-color:
              rgba(59, 130, 246, 0.5);

            transform:
              translateY(-1px);
          }


          .citation-preview-trigger:focus-visible {
            outline: none;

            box-shadow:
              0 0 0 3px
              rgba(59, 130, 246, 0.22);
          }


          /* ==========================================
             CARD
          ========================================== */

          .citation-preview-card {
            position: absolute;

            left: 50%;
            bottom: calc(100% + 10px);

            transform:
              translateX(-50%);

            z-index: 9999;

            width: min(
              340px,
              calc(100vw - 32px)
            );

            box-sizing:
              border-box;

            display: flex;
            flex-direction: column;

            padding: 14px;

            border:
              1px solid
              rgba(127, 127, 127, 0.22);

            border-radius: 14px;

            background:
              var(
                --citation-preview-bg,
                #ffffff
              );

            color:
              var(
                --citation-preview-text,
                #171717
              );

            box-shadow:
              0 14px 40px
              rgba(0, 0, 0, 0.16);

            text-align: left;

            white-space: normal;
          }


          /* Arrow */

          .citation-preview-card::after {
            content: "";

            position: absolute;

            top: 100%;
            left: 50%;

            width: 10px;
            height: 10px;

            background:
              var(
                --citation-preview-bg,
                #ffffff
              );

            border-right:
              1px solid
              rgba(127, 127, 127, 0.22);

            border-bottom:
              1px solid
              rgba(127, 127, 127, 0.22);

            transform:
              translate(-50%, -5px)
              rotate(45deg);
          }


          /* ==========================================
             HEADER
          ========================================== */

          .citation-preview-header {
            display: flex;
            align-items: center;
            gap: 7px;

            margin-bottom: 8px;
          }


          .citation-preview-number {
            display: inline-flex;
            align-items: center;
            justify-content: center;

            color:
              rgb(37, 99, 235);

            font-size: 12px;
            font-weight: 800;
          }


          .citation-preview-source-label {
            font-size: 11px;
            font-weight: 700;

            opacity: 0.58;

            text-transform:
              uppercase;

            letter-spacing:
              0.05em;
          }


          /* ==========================================
             TITLE
          ========================================== */

          .citation-preview-title {
            display: block;

            margin-bottom: 5px;

            font-size: 14px;
            font-weight: 750;
            line-height: 1.4;
          }


          /* ==========================================
             DOMAIN
          ========================================== */

          .citation-preview-domain {
            display: block;

            margin-bottom: 9px;

            font-size: 11px;
            font-weight: 600;

            opacity: 0.62;

            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }


          /* ==========================================
             SNIPPET
          ========================================== */

          .citation-preview-snippet {
            display: -webkit-box;

            margin-bottom: 12px;

            overflow: hidden;

            -webkit-box-orient:
              vertical;

            -webkit-line-clamp: 4;

            font-size: 12px;
            font-weight: 400;
            line-height: 1.55;

            opacity: 0.8;
          }


          .citation-preview-no-snippet {
            display: block;

            margin-bottom: 12px;

            font-size: 12px;
            line-height: 1.5;

            opacity: 0.58;
          }


          /* ==========================================
             OPEN SOURCE
          ========================================== */

          .citation-preview-open {
            align-self: flex-start;

            display: inline-flex;
            align-items: center;
            gap: 5px;

            padding: 7px 10px;

            border-radius: 8px;

            background:
              rgba(59, 130, 246, 0.1);

            color:
              rgb(37, 99, 235);

            font-size: 12px;
            font-weight: 700;

            text-decoration: none;

            transition:
              background 150ms ease,
              transform 150ms ease;
          }


          .citation-preview-open:hover {
            background:
              rgba(59, 130, 246, 0.18);

            transform:
              translateY(-1px);
          }


          .citation-preview-open-disabled {
            cursor: default;
            opacity: 0.55;
          }


          /* ==========================================
             DARK MODE
          ========================================== */

          @media
          (prefers-color-scheme: dark) {

            .citation-preview-card {
              --citation-preview-bg:
                #202123;

              --citation-preview-text:
                #f4f4f5;

              border-color:
                rgba(255, 255, 255, 0.12);

              box-shadow:
                0 16px 46px
                rgba(0, 0, 0, 0.42);
            }


            .citation-preview-card::after {
              border-color:
                rgba(255, 255, 255, 0.12);
            }


            .citation-preview-trigger {
              color:
                rgb(147, 197, 253);

              background:
                rgba(59, 130, 246, 0.15);

              border-color:
                rgba(96, 165, 250, 0.28);
            }


            .citation-preview-open {
              color:
                rgb(147, 197, 253);

              background:
                rgba(59, 130, 246, 0.16);
            }
          }


          /* ==========================================
             MOBILE
          ========================================== */

          @media
          (max-width: 560px) {

            .citation-preview-card {
              position: fixed;

              left: 16px;
              right: 16px;
              bottom: 18px;

              width: auto;

              transform: none;

              border-radius: 16px;

              z-index: 10000;
            }


            .citation-preview-card::after {
              display: none;
            }


            .citation-preview-trigger {
              min-width: 22px;
              height: 22px;

              font-size: 11px;
            }
          }
        `}
      </style>
    </span>
  );
}


export default CitationPreview;