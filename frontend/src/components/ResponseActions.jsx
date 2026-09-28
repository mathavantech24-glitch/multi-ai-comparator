import { useState } from "react";

import { jsPDF } from "jspdf";

import ReadAloud from "./ReadAloud";


// ============================================================
// FILE HELPERS
// ============================================================

function sanitizeFileName(value = "") {
  return (
    String(value)
      .trim()
      .replace(
        /[<>:"/\\|?*\u0000-\u001F]/g,
        "-"
      )
      .replace(
        /\s+/g,
        "-"
      )
      .replace(
        /-+/g,
        "-"
      )
      .replace(
        /^-|-$/g,
        ""
      )
      .slice(
        0,
        80
      ) ||
    "ai-response"
  );
}


function downloadFile({
  content,
  fileName,
  mimeType,
}) {
  const blob =
    new Blob(
      [content],
      {
        type:
          `${mimeType};charset=utf-8`,
      }
    );


  const url =
    URL.createObjectURL(
      blob
    );


  const link =
    document.createElement(
      "a"
    );


  link.href =
    url;

  link.download =
    fileName;


  document.body.appendChild(
    link
  );

  link.click();

  document.body.removeChild(
    link
  );


  URL.revokeObjectURL(
    url
  );
}


// ============================================================
// MARKDOWN → PLAIN TEXT
// ============================================================

function markdownToPlainText(
  markdown = ""
) {
  return String(markdown)

    // Fenced code.
    .replace(
      /```[\w#+.-]*\n?([\s\S]*?)```/g,
      "$1"
    )

    // Inline code.
    .replace(
      /`([^`]+)`/g,
      "$1"
    )

    // Images.
    .replace(
      /!\[([^\]]*)\]\([^)]+\)/g,
      "$1"
    )

    // Links.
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

    // Excess blank lines.
    .replace(
      /\n{3,}/g,
      "\n\n"
    )

    .trim();
}


// ============================================================
// DATE
// ============================================================

function formatGeneratedDate() {
  return new Intl.DateTimeFormat(
    undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(
    new Date()
  );
}


// ============================================================
// PDF WRAPPED TEXT
// ============================================================

function addWrappedText({
  doc,
  text,
  x,
  y,
  maxWidth,
  lineHeight = 6,
  fontSize = 10.5,
  fontStyle = "normal",
  bottomMargin = 18,
}) {
  const pageHeight =
    doc.internal.pageSize
      .getHeight();


  const lines =
    doc.splitTextToSize(
      String(
        text || ""
      ),
      maxWidth
    );


  doc.setFont(
    "helvetica",
    fontStyle
  );

  doc.setFontSize(
    fontSize
  );


  let currentY =
    y;


  lines.forEach(
    (line) => {

      if (
        currentY >
        pageHeight -
          bottomMargin
      ) {
        doc.addPage();

        currentY = 18;


        doc.setFont(
          "helvetica",
          fontStyle
        );

        doc.setFontSize(
          fontSize
        );
      }


      doc.text(
        line || " ",
        x,
        currentY
      );


      currentY +=
        lineHeight;
    }
  );


  return currentY;
}


// ============================================================
// HTML ESCAPING
// ============================================================

function escapeHtml(value = "") {
  return String(value)

    .replace(
      /&/g,
      "&amp;"
    )

    .replace(
      /</g,
      "&lt;"
    )

    .replace(
      />/g,
      "&gt;"
    )

    .replace(
      /"/g,
      "&quot;"
    )

    .replace(
      /'/g,
      "&#039;"
    );
}


// ============================================================
// RESPONSE ACTIONS
// ============================================================

function ResponseActions({
  content = "",
  modelName = "AI",
  prompt = "",
}) {
  const [
    copied,
    setCopied,
  ] = useState(false);


  const [
    showDownloadMenu,
    setShowDownloadMenu,
  ] = useState(false);


  const [
    pdfGenerating,
    setPdfGenerating,
  ] = useState(false);


  // ==========================================================
  // FILE NAME
  // ==========================================================

  const baseFileName =
    sanitizeFileName(
      `${modelName}-response`
    );


  // ==========================================================
  // COPY
  // ==========================================================

  const handleCopy =
    async () => {

      if (!content) {
        return;
      }


      try {
        await navigator.clipboard
          .writeText(
            content
          );


        setCopied(
          true
        );


        window.setTimeout(
          () => {
            setCopied(
              false
            );
          },
          2000
        );

      } catch (error) {
        console.error(
          "Unable to copy response:",
          error
        );
      }
    };


  // ==========================================================
  // DOWNLOAD MARKDOWN
  // ==========================================================

  const handleDownloadMarkdown =
    () => {

      if (!content) {
        return;
      }


      downloadFile({
        content,

        fileName:
          `${baseFileName}.md`,

        mimeType:
          "text/markdown",
      });


      setShowDownloadMenu(
        false
      );
    };


  // ==========================================================
  // DOWNLOAD TEXT
  // ==========================================================

  const handleDownloadText =
    () => {

      if (!content) {
        return;
      }


      const plainText =
        markdownToPlainText(
          content
        );


      downloadFile({
        content:
          plainText,

        fileName:
          `${baseFileName}.txt`,

        mimeType:
          "text/plain",
      });


      setShowDownloadMenu(
        false
      );
    };


  // ==========================================================
  // DOWNLOAD PDF
  // ==========================================================

  const handleDownloadPdf =
    async () => {

      if (
        !content ||
        pdfGenerating
      ) {
        return;
      }


      setPdfGenerating(
        true
      );


      try {
        const doc =
          new jsPDF({
            orientation:
              "portrait",

            unit:
              "mm",

            format:
              "a4",
          });


        const pageWidth =
          doc.internal.pageSize
            .getWidth();


        const marginX =
          18;


        const maxWidth =
          pageWidth -
          marginX * 2;


        let y =
          20;


        // ----------------------------------------------
        // TITLE
        // ----------------------------------------------

        doc.setFont(
          "helvetica",
          "bold"
        );

        doc.setFontSize(
          17
        );


        doc.text(
          "MULTI AI RESPONSE",
          marginX,
          y
        );


        y += 10;


        // ----------------------------------------------
        // MODEL
        // ----------------------------------------------

        doc.setFont(
          "helvetica",
          "normal"
        );

        doc.setFontSize(
          10
        );


        doc.text(
          `Model: ${
            modelName ||
            "AI"
          }`,
          marginX,
          y
        );


        y += 6;


        doc.text(
          `Generated: ${formatGeneratedDate()}`,
          marginX,
          y
        );


        y += 7;


        doc.setDrawColor(
          210
        );


        doc.line(
          marginX,
          y,
          pageWidth -
            marginX,
          y
        );


        y += 10;


        // ----------------------------------------------
        // PROMPT
        // ----------------------------------------------

        if (prompt) {
          doc.setFont(
            "helvetica",
            "bold"
          );

          doc.setFontSize(
            11
          );


          doc.text(
            "PROMPT",
            marginX,
            y
          );


          y += 7;


          y =
            addWrappedText({
              doc,

              text:
                markdownToPlainText(
                  prompt
                ),

              x:
                marginX,

              y,

              maxWidth,

              lineHeight:
                5.5,

              fontSize:
                10,
            });


          y += 7;
        }


        // ----------------------------------------------
        // RESPONSE
        // ----------------------------------------------

        doc.setFont(
          "helvetica",
          "bold"
        );

        doc.setFontSize(
          11
        );


        doc.text(
          "RESPONSE",
          marginX,
          y
        );


        y += 7;


        const plainResponse =
          markdownToPlainText(
            content
          );


        addWrappedText({
          doc,

          text:
            plainResponse,

          x:
            marginX,

          y,

          maxWidth,

          lineHeight:
            5.5,

          fontSize:
            10,
        });


        // ----------------------------------------------
        // PAGE NUMBERS
        // ----------------------------------------------

        const totalPages =
          doc.getNumberOfPages();


        for (
          let pageNumber = 1;
          pageNumber <=
            totalPages;
          pageNumber += 1
        ) {
          doc.setPage(
            pageNumber
          );


          const pageHeight =
            doc.internal.pageSize
              .getHeight();


          doc.setFont(
            "helvetica",
            "normal"
          );

          doc.setFontSize(
            8
          );

          doc.setTextColor(
            120
          );


          doc.text(
            `Page ${pageNumber} of ${totalPages}`,
            pageWidth -
              marginX,
            pageHeight -
              8,
            {
              align:
                "right",
            }
          );


          doc.setTextColor(
            0
          );
        }


        doc.save(
          `${baseFileName}.pdf`
        );


        setShowDownloadMenu(
          false
        );

      } catch (error) {
        console.error(
          "Unable to generate PDF:",
          error
        );

      } finally {
        setPdfGenerating(
          false
        );
      }
    };


  // ==========================================================
  // PRINT
  // ==========================================================

  const handlePrint =
    () => {

      if (!content) {
        return;
      }


      const printWindow =
        window.open(
          "",
          "_blank",
          "width=900,height=700"
        );


      if (!printWindow) {
        console.error(
          "Print window was blocked by the browser."
        );

        return;
      }


      const escapedModel =
        escapeHtml(
          modelName
        );


      const escapedPrompt =
        escapeHtml(
          prompt
        );


      const escapedContent =
        escapeHtml(
          content
        );


      printWindow.document.write(`
<!doctype html>

<html>

<head>

<meta charset="utf-8" />

<meta
  name="viewport"
  content="width=device-width, initial-scale=1"
/>

<title>
  ${escapedModel} Response
</title>

<style>

@page {
  margin: 18mm;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;

  color: #202123;

  background: #ffffff;

  font-family:
    Arial,
    Helvetica,
    sans-serif;

  font-size: 14px;

  line-height: 1.65;
}

.container {
  max-width: 900px;

  margin: 0 auto;
}

.header {
  padding-bottom: 14px;

  margin-bottom: 22px;

  border-bottom:
    1px solid #dddddd;
}

.model {
  margin: 0;

  font-size: 22px;
}

.label {
  margin-top: 18px;

  margin-bottom: 6px;

  color: #666666;

  font-size: 11px;

  font-weight: 700;

  text-transform:
    uppercase;

  letter-spacing:
    0.06em;
}

.prompt {
  margin: 0;

  padding: 12px;

  border-radius: 8px;

  background: #f5f5f5;

  white-space: pre-wrap;

  overflow-wrap: anywhere;
}

.response {
  margin-top: 12px;

  white-space: pre-wrap;

  overflow-wrap: anywhere;

  font-family:
    "SFMono-Regular",
    Consolas,
    "Liberation Mono",
    Menlo,
    monospace;
}

@media print {

  body {
    print-color-adjust:
      exact;

    -webkit-print-color-adjust:
      exact;
  }

}

</style>

</head>

<body>

<main class="container">

<header class="header">

<h1 class="model">
${escapedModel}
</h1>

</header>

${
  prompt
    ? `
<div class="label">
Prompt
</div>

<div class="prompt">
${escapedPrompt}
</div>
`
    : ""
}

<div class="label">
Response
</div>

<div class="response">
${escapedContent}
</div>

</main>

<script>

window.addEventListener(
  "load",
  () => {
    window.print();
  }
);

<\/script>

</body>

</html>
      `);


      printWindow.document
        .close();
    };


  // ==========================================================
  // RENDER
  // ==========================================================

  return (

    <div
      style={
        styles.container
      }
    >

      {/* ======================================================
          COPY
      ====================================================== */}

      <button
        type="button"

        onClick={
          handleCopy
        }

        disabled={
          !content
        }

        style={{
          ...styles.actionButton,

          ...(
            !content
              ? styles.disabledButton
              : {}
          ),
        }}

        title={
          "Copy complete response"
        }
      >

        <span
          style={
            styles.icon
          }
        >
          {copied
            ? "✓"
            : "⧉"}
        </span>


        {copied
          ? "Copied"
          : "Copy Response"}

      </button>


      {/* ======================================================
          DOWNLOAD
      ====================================================== */}

      <div
        style={
          styles.downloadContainer
        }
      >

        <button
          type="button"

          onClick={() => {
            setShowDownloadMenu(
              (current) =>
                !current
            );
          }}

          disabled={
            !content
          }

          style={{
            ...styles.actionButton,

            ...(
              !content
                ? styles.disabledButton
                : {}
            ),
          }}

          title={
            "Download response"
          }

          aria-expanded={
            showDownloadMenu
          }
        >

          <span
            style={
              styles.icon
            }
          >
            ↓
          </span>

          Download

          <span
            style={
              styles.chevron
            }
          >
            {showDownloadMenu
              ? "▴"
              : "▾"}
          </span>

        </button>


        {showDownloadMenu && (

          <div
            style={
              styles.downloadMenu
            }
          >

            {/* MARKDOWN */}

            <button
              type="button"

              onClick={
                handleDownloadMarkdown
              }

              style={
                styles.menuItem
              }
            >

              <span
                style={
                  styles.menuIcon
                }
              >
                MD
              </span>


              <span>

                <strong>
                  Markdown
                </strong>

                <small
                  style={
                    styles.menuDescription
                  }
                >
                  .md
                </small>

              </span>

            </button>


            {/* TEXT */}

            <button
              type="button"

              onClick={
                handleDownloadText
              }

              style={
                styles.menuItem
              }
            >

              <span
                style={
                  styles.menuIcon
                }
              >
                TXT
              </span>


              <span>

                <strong>
                  Plain Text
                </strong>

                <small
                  style={
                    styles.menuDescription
                  }
                >
                  .txt
                </small>

              </span>

            </button>


            {/* PDF */}

            <button
              type="button"

              onClick={
                handleDownloadPdf
              }

              disabled={
                pdfGenerating
              }

              style={{
                ...styles.menuItem,

                ...(
                  pdfGenerating
                    ? styles.disabledButton
                    : {}
                ),
              }}
            >

              <span
                style={
                  styles.menuIcon
                }
              >
                PDF
              </span>


              <span>

                <strong>
                  {pdfGenerating
                    ? "Creating PDF..."
                    : "PDF Document"}
                </strong>

                <small
                  style={
                    styles.menuDescription
                  }
                >
                  .pdf
                </small>

              </span>

            </button>

          </div>

        )}

      </div>


      {/* ======================================================
          PRINT
      ====================================================== */}

      <button
        type="button"

        onClick={
          handlePrint
        }

        disabled={
          !content
        }

        style={{
          ...styles.actionButton,

          ...(
            !content
              ? styles.disabledButton
              : {}
          ),
        }}

        title={
          "Print response"
        }
      >

        <span
          style={
            styles.icon
          }
        >
          ⎙
        </span>

        Print

      </button>


      {/* ======================================================
          READ ALOUD
      ====================================================== */}

      <ReadAloud
        text={content}
        compact
      />

    </div>

  );
}


// ============================================================
// STYLES
// ============================================================

const styles = {

  container: {
    display: "flex",

    alignItems: "center",

    justifyContent: "flex-end",

    flexWrap: "wrap",

    gap: "5px",

    width: "100%",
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


  disabledButton: {
    opacity: 0.45,

    cursor: "not-allowed",
  },


  icon: {
    display: "inline-flex",

    alignItems: "center",

    justifyContent: "center",

    minWidth: "14px",

    fontSize: "14px",

    lineHeight: 1,
  },


  chevron: {
    marginLeft: "2px",

    fontSize: "10px",
  },


  // ==========================================================
  // DOWNLOAD
  // ==========================================================

  downloadContainer: {
    position: "relative",

    display: "inline-flex",
  },


  downloadMenu: {
    position: "absolute",

    top: "calc(100% + 6px)",

    right: 0,

    zIndex: 1000,

    width: "200px",

    padding: "6px",

    border:
      "1px solid #e5e5e5",

    borderRadius: "10px",

    background: "#ffffff",

    boxShadow:
      "0 10px 30px rgba(0, 0, 0, 0.12)",
  },


  menuItem: {
    width: "100%",

    display: "flex",

    alignItems: "center",

    gap: "10px",

    padding: "9px 10px",

    border: "none",

    borderRadius: "7px",

    background: "transparent",

    color: "#202123",

    fontFamily: "inherit",

    fontSize: "12px",

    textAlign: "left",

    cursor: "pointer",
  },


  menuIcon: {
    minWidth: "34px",

    padding: "4px 5px",

    borderRadius: "5px",

    background: "#f3f3f3",

    color: "#555555",

    fontSize: "9px",

    fontWeight: "700",

    textAlign: "center",
  },


  menuDescription: {
    display: "block",

    marginTop: "2px",

    color: "#888888",

    fontSize: "10px",

    fontWeight: "400",
  },

};


export default ResponseActions;