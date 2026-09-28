import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Prism as SyntaxHighlighter,
} from "react-syntax-highlighter";

import {
  oneLight,
} from "react-syntax-highlighter/dist/esm/styles/prism";


// ============================================================
// LANGUAGE CONFIGURATION
// ============================================================

const LANGUAGE_CONFIG = {
  js: { name: "JavaScript", extension: "js" },
  javascript: { name: "JavaScript", extension: "js" },
  jsx: { name: "React JSX", extension: "jsx" },
  ts: { name: "TypeScript", extension: "ts" },
  typescript: { name: "TypeScript", extension: "ts" },
  tsx: { name: "React TSX", extension: "tsx" },
  py: { name: "Python", extension: "py" },
  python: { name: "Python", extension: "py" },
  java: { name: "Java", extension: "java" },
  c: { name: "C", extension: "c" },
  cpp: { name: "C++", extension: "cpp" },
  "c++": { name: "C++", extension: "cpp" },
  cs: { name: "C#", extension: "cs" },
  csharp: { name: "C#", extension: "cs" },
  html: { name: "HTML", extension: "html" },
  css: { name: "CSS", extension: "css" },
  sql: { name: "SQL", extension: "sql" },
  json: { name: "JSON", extension: "json" },
  bash: { name: "Bash", extension: "sh" },
  shell: { name: "Shell", extension: "sh" },
  sh: { name: "Shell", extension: "sh" },
  powershell: { name: "PowerShell", extension: "ps1" },
  php: { name: "PHP", extension: "php" },
  ruby: { name: "Ruby", extension: "rb" },
  go: { name: "Go", extension: "go" },
  rust: { name: "Rust", extension: "rs" },
  dart: { name: "Dart", extension: "dart" },
  kotlin: { name: "Kotlin", extension: "kt" },
  swift: { name: "Swift", extension: "swift" },
  xml: { name: "XML", extension: "xml" },
  yaml: { name: "YAML", extension: "yaml" },
  yml: { name: "YAML", extension: "yml" },
  markdown: { name: "Markdown", extension: "md" },
  md: { name: "Markdown", extension: "md" },
  text: { name: "Text", extension: "txt" },
};


// ============================================================
// LANGUAGE HELPERS
// ============================================================

function normalizeLanguage(language) {
  return (language || "text").toLowerCase();
}


function getLanguageInfo(language) {
  const normalizedLanguage = normalizeLanguage(language);

  return (
    LANGUAGE_CONFIG[normalizedLanguage] || {
      name:
        normalizedLanguage === "text"
          ? "Code"
          : normalizedLanguage.toUpperCase(),
      extension: "txt",
    }
  );
}


function isRunnableJavaScript(language) {
  const normalized = normalizeLanguage(language);

  // Only plain browser JavaScript is executed in Step 7.
  // JSX/TypeScript require a compiler/transpiler and are not run here.
  return (
    normalized === "js" ||
    normalized === "javascript"
  );
}


function isPreviewableHtml(language) {
  return normalizeLanguage(language) === "html";
}


// ============================================================
// SMART DOWNLOAD FILE NAME
// ============================================================

function createFileName(language, code = "") {
  const normalizedLanguage = normalizeLanguage(language);
  const languageInfo = getLanguageInfo(normalizedLanguage);

  if (normalizedLanguage === "java") {
    const publicClassMatch = code.match(
      /public\s+class\s+([A-Za-z_$][\w$]*)/
    );

    if (publicClassMatch) {
      return `${publicClassMatch[1]}.java`;
    }

    const classMatch = code.match(
      /\bclass\s+([A-Za-z_$][\w$]*)/
    );

    if (classMatch) {
      return `${classMatch[1]}.java`;
    }

    return "Main.java";
  }

  if (normalizedLanguage === "html") return "index.html";
  if (normalizedLanguage === "css") return "style.css";
  if (normalizedLanguage === "json") return "data.json";
  if (normalizedLanguage === "sql") return "query.sql";
  if (normalizedLanguage === "jsx") return "Component.jsx";
  if (normalizedLanguage === "tsx") return "Component.tsx";
  if (normalizedLanguage === "dart") return "main.dart";

  if (
    normalizedLanguage === "bash" ||
    normalizedLanguage === "shell" ||
    normalizedLanguage === "sh"
  ) {
    return "script.sh";
  }

  if (normalizedLanguage === "powershell") {
    return "script.ps1";
  }

  const programLanguages = new Set([
    "python",
    "py",
    "c",
    "cpp",
    "c++",
    "javascript",
    "js",
    "typescript",
    "ts",
    "csharp",
    "cs",
    "php",
    "ruby",
    "go",
    "rust",
    "kotlin",
    "swift",
  ]);

  if (programLanguages.has(normalizedLanguage)) {
    return `program.${languageInfo.extension}`;
  }

  return `generated-code.${languageInfo.extension}`;
}


// ============================================================
// JAVASCRIPT SANDBOX DOCUMENT
// ============================================================

function createJavaScriptRunnerDocument(code) {
  /*
   * The generated program runs inside a sandboxed iframe.
   * Console output/errors are rendered inside that iframe.
   * The iframe has no allow-same-origin permission.
   */

  const safeCode = JSON.stringify(code).replace(
    /<\/script/gi,
    "<\\/script"
  );

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1"
  />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #202123;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
    }

    #output {
      min-height: 80px;
      padding: 14px;
      box-sizing: border-box;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    .line {
      margin: 0 0 7px;
    }

    .error {
      color: #b42318;
      background: #fff1f0;
      border: 1px solid #ffccc7;
      border-radius: 6px;
      padding: 9px 10px;
      margin: 0 0 8px;
      white-space: pre-wrap;
    }

    .error::before {
      content: "Runtime error";
      display: block;
      margin-bottom: 5px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .empty {
      color: #777777;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div id="output"></div>

  <script>
    (() => {
      const output = document.getElementById("output");
      let hasOutput = false;

      const formatValue = (value) => {
        if (typeof value === "string") {
          return value;
        }

        if (typeof value === "undefined") {
          return "undefined";
        }

        if (typeof value === "function") {
          return value.toString();
        }

        try {
          return JSON.stringify(value, null, 2);
        } catch {
          return String(value);
        }
      };

      const write = (type, values) => {
        hasOutput = true;

        const line = document.createElement("div");
        line.className =
          type === "error"
            ? "line error"
            : "line";

        line.textContent = values
          .map(formatValue)
          .join(" ");

        output.appendChild(line);
      };

      console.log = (...values) => write("log", values);
      console.info = (...values) => write("log", values);
      console.warn = (...values) => write("log", values);
      console.error = (...values) => write("error", values);

      window.onerror = (
        message,
        source,
        line,
        column,
        error
      ) => {
        write("error", [
          error?.stack || message
        ]);

        return true;
      };

      window.onunhandledrejection = (event) => {
        write("error", [
          event.reason?.stack ||
          event.reason ||
          "Unhandled promise rejection"
        ]);
      };

      const sourceCode = ${safeCode};

      try {
        const execute = new Function(sourceCode);
        const result = execute();

        if (
          typeof result !== "undefined" &&
          result !== null
        ) {
          write("log", [result]);
        }
      } catch (error) {
        write("error", [
          error?.stack || error?.message || String(error)
        ]);
      }

      setTimeout(() => {
        if (!hasOutput) {
          const empty = document.createElement("div");
          empty.className = "empty";
          empty.textContent =
            "Program finished without console output.";
          output.appendChild(empty);
        }
      }, 0);
    })();
  <\/script>
</body>
</html>`;
}


// ============================================================
// CODE BLOCK
// ============================================================

function CodeBlock({
  code,
  language,
  syntaxProps,
}) {
  const [copied, setCopied] = useState(false);
  const [runnerKey, setRunnerKey] = useState(0);
  const [showJavaScriptOutput, setShowJavaScriptOutput] =
    useState(false);
  const [showHtmlPreview, setShowHtmlPreview] =
    useState(false);
  const [isPreviewExpanded, setIsPreviewExpanded] =
    useState(false);

  const languageInfo = getLanguageInfo(language);
  const canRunJavaScript = isRunnableJavaScript(language);
  const canPreviewHtml = isPreviewableHtml(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Unable to copy code:", error);
    }
  };

  const handleDownload = () => {
    try {
      const blob = new Blob(
        [code],
        {
          type: "text/plain;charset=utf-8",
        }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = createFileName(language, code);

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Unable to download code:", error);
    }
  };

  const handleRunJavaScript = () => {
    setRunnerKey((current) => current + 1);
    setShowJavaScriptOutput(true);
    setShowHtmlPreview(false);
    setIsPreviewExpanded(false);
  };

  const handlePreviewHtml = () => {
    setRunnerKey((current) => current + 1);
    setShowHtmlPreview(true);
    setShowJavaScriptOutput(false);
  };

  const handleClearOutput = () => {
    setShowJavaScriptOutput(false);
    setRunnerKey((current) => current + 1);
  };

  const handleClearPreview = () => {
    setShowHtmlPreview(false);
    setIsPreviewExpanded(false);
    setRunnerKey((current) => current + 1);
  };

  const closeExecutionPanel = () => {
    setShowJavaScriptOutput(false);
    setShowHtmlPreview(false);
    setIsPreviewExpanded(false);
  };

  const togglePreviewExpanded = () => {
    setIsPreviewExpanded((current) => !current);
  };

  const javaScriptDocument =
    createJavaScriptRunnerDocument(code);

  return (
    <div style={styles.codeContainer}>
      <div style={styles.codeHeader}>
        <span style={styles.language}>
          {languageInfo.name}
        </span>

        <div style={styles.codeActions}>
          {canRunJavaScript && (
            <>
              <button
                type="button"
                onClick={handleRunJavaScript}
                style={styles.primaryActionButton}
                title="Run JavaScript in browser sandbox"
              >
                <span style={styles.actionIcon}>▶</span>
                {showJavaScriptOutput ? "Re-run" : "Run"}
              </button>
            </>
          )}

          {canPreviewHtml && (
            <>
              <button
                type="button"
                onClick={handlePreviewHtml}
                style={styles.primaryActionButton}
                title="Preview HTML in browser sandbox"
              >
                <span style={styles.actionIcon}>◫</span>
                {showHtmlPreview ? "Refresh" : "Preview"}
              </button>

              {showHtmlPreview && (
                <button
                  type="button"
                  onClick={togglePreviewExpanded}
                  style={styles.actionButton}
                  title={
                    isPreviewExpanded
                      ? "Exit expanded preview"
                      : "Expand preview"
                  }
                >
                  <span style={styles.actionIcon}>
                    {isPreviewExpanded ? "↙" : "⛶"}
                  </span>
                  {isPreviewExpanded ? "Restore" : "Expand"}
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleCopy}
            style={styles.actionButton}
            title="Copy code"
          >
            <span style={styles.actionIcon}>
              {copied ? "✓" : "⧉"}
            </span>
            {copied ? "Copied" : "Copy"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            style={styles.actionButton}
            title={`Download ${languageInfo.name} code`}
          >
            <span style={styles.actionIcon}>↓</span>
            Download
          </button>
        </div>
      </div>

      <SyntaxHighlighter
        language={normalizeLanguage(language)}
        style={oneLight}
        customStyle={styles.syntaxHighlighter}
        codeTagProps={{
          style: {
            fontFamily:
              '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
            fontSize: "14px",
            lineHeight: "1.65",
          },
        }}
        wrapLongLines={false}
        {...syntaxProps}
      >
        {code}
      </SyntaxHighlighter>

      {showJavaScriptOutput && (
        <div style={styles.executionPanel}>
          <div style={styles.executionHeader}>
            <div style={styles.executionTitleGroup}>
              <span style={styles.statusDot} />
              <span style={styles.executionTitle}>
                JavaScript Output
              </span>
            </div>

            <div style={styles.executionActions}>
              <button
                type="button"
                onClick={handleRunJavaScript}
                style={styles.panelActionButton}
                title="Run code again"
              >
                ↻ Re-run
              </button>

              <button
                type="button"
                onClick={handleClearOutput}
                style={styles.panelActionButton}
                title="Clear output"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={closeExecutionPanel}
                style={styles.closeButton}
                title="Close output"
                aria-label="Close JavaScript output"
              >
                ×
              </button>
            </div>
          </div>

          <iframe
            key={`js-${runnerKey}`}
            title="JavaScript output"
            sandbox="allow-scripts"
            srcDoc={javaScriptDocument}
            style={styles.outputFrame}
          />
        </div>
      )}

      {showHtmlPreview && (
        <div
          style={
            isPreviewExpanded
              ? styles.expandedPreviewOverlay
              : styles.executionPanel
          }
        >
          <div
            style={
              isPreviewExpanded
                ? styles.expandedPreviewContainer
                : undefined
            }
          >
            <div style={styles.executionHeader}>
              <div style={styles.executionTitleGroup}>
                <span style={styles.previewDot} />
                <span style={styles.executionTitle}>
                  HTML Preview
                </span>
              </div>

              <div style={styles.executionActions}>
                <button
                  type="button"
                  onClick={handlePreviewHtml}
                  style={styles.panelActionButton}
                  title="Refresh preview"
                >
                  ↻ Refresh
                </button>

                <button
                  type="button"
                  onClick={togglePreviewExpanded}
                  style={styles.panelActionButton}
                  title={
                    isPreviewExpanded
                      ? "Exit expanded preview"
                      : "Expand preview"
                  }
                >
                  {isPreviewExpanded ? "↙ Restore" : "⛶ Expand"}
                </button>

                <button
                  type="button"
                  onClick={handleClearPreview}
                  style={styles.panelActionButton}
                  title="Clear preview"
                >
                  Clear
                </button>

                <button
                  type="button"
                  onClick={closeExecutionPanel}
                  style={styles.closeButton}
                  title="Close preview"
                  aria-label="Close HTML preview"
                >
                  ×
                </button>
              </div>
            </div>

            <iframe
              key={`html-${runnerKey}`}
              title="HTML preview"
              sandbox="allow-scripts"
              srcDoc={code}
              style={
                isPreviewExpanded
                  ? styles.expandedPreviewFrame
                  : styles.previewFrame
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MARKDOWN RENDERER
// ============================================================

function MarkdownRenderer({
  content,
}) {
  if (!content) {
    return null;
  }

  return (
    <div style={styles.container}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({
            inline,
            className,
            children,
            ...props
          }) {
            const match =
              /language-([\w#+-]+)/.exec(
                className || ""
              );

            const language =
              match
                ? match[1]
                : "text";

            const codeText =
              String(children).replace(
                /\n$/,
                ""
              );

            if (inline) {
              return (
                <code
                  style={styles.inlineCode}
                  {...props}
                >
                  {children}
                </code>
              );
            }

            return (
              <CodeBlock
                code={codeText}
                language={language}
                syntaxProps={props}
              />
            );
          },

          p({ children }) {
            return (
              <p style={styles.paragraph}>
                {children}
              </p>
            );
          },

          h1({ children }) {
            return <h1 style={styles.h1}>{children}</h1>;
          },

          h2({ children }) {
            return <h2 style={styles.h2}>{children}</h2>;
          },

          h3({ children }) {
            return <h3 style={styles.h3}>{children}</h3>;
          },

          h4({ children }) {
            return <h4 style={styles.h4}>{children}</h4>;
          },

          ul({ children }) {
            return <ul style={styles.list}>{children}</ul>;
          },

          ol({ children }) {
            return <ol style={styles.list}>{children}</ol>;
          },

          li({ children }) {
            return (
              <li style={styles.listItem}>
                {children}
              </li>
            );
          },

          blockquote({ children }) {
            return (
              <blockquote style={styles.blockquote}>
                {children}
              </blockquote>
            );
          },

          a({ href, children }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.link}
              >
                {children}
              </a>
            );
          },

          table({ children }) {
            return (
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  {children}
                </table>
              </div>
            );
          },

          thead({ children }) {
            return (
              <thead style={styles.tableHead}>
                {children}
              </thead>
            );
          },

          th({ children }) {
            return (
              <th style={styles.tableHeader}>
                {children}
              </th>
            );
          },

          td({ children }) {
            return (
              <td style={styles.tableCell}>
                {children}
              </td>
            );
          },

          hr() {
            return <hr style={styles.hr} />;
          },

          strong({ children }) {
            return (
              <strong style={styles.strong}>
                {children}
              </strong>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}


// ============================================================
// STYLES
// ============================================================

const styles = {
  container: {
    width: "100%",
    minWidth: 0,
    color: "#202123",
    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: "15px",
    lineHeight: "1.7",
    overflowWrap: "break-word",
  },

  paragraph: {
    margin: "0 0 16px 0",
    lineHeight: "1.75",
  },

  h1: {
    margin: "24px 0 14px",
    fontSize: "24px",
    lineHeight: "1.3",
    fontWeight: "700",
  },

  h2: {
    margin: "22px 0 12px",
    fontSize: "20px",
    lineHeight: "1.35",
    fontWeight: "700",
  },

  h3: {
    margin: "20px 0 10px",
    fontSize: "17px",
    lineHeight: "1.4",
    fontWeight: "650",
  },

  h4: {
    margin: "18px 0 8px",
    fontSize: "15px",
    fontWeight: "650",
  },

  list: {
    margin: "10px 0 18px",
    paddingLeft: "28px",
  },

  listItem: {
    marginBottom: "7px",
    paddingLeft: "3px",
  },

  inlineCode: {
    background: "#f3f3f3",
    border: "1px solid #e8e8e8",
    borderRadius: "5px",
    padding: "2px 5px",
    fontFamily:
      '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
    fontSize: "0.9em",
    color: "#202123",
  },

  codeContainer: {
    width: "100%",
    minWidth: 0,
    margin: "18px 0",
    border: "1px solid #e5e5e5",
    borderRadius: "10px",
    overflow: "hidden",
    background: "#fafafa",
  },

  codeHeader: {
    minHeight: "44px",
    padding: "6px 10px 6px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
    background: "#f5f5f5",
    borderBottom: "1px solid #e5e5e5",
  },

  language: {
    minWidth: 0,
    fontSize: "12px",
    fontWeight: "600",
    color: "#666666",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },

  codeActions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "3px",
    flexWrap: "wrap",
  },

  actionButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    border: "none",
    background: "transparent",
    color: "#555555",
    fontSize: "12px",
    fontWeight: "500",
    cursor: "pointer",
    padding: "7px 8px",
    borderRadius: "6px",
    fontFamily: "inherit",
  },

  primaryActionButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    border: "1px solid #d7d7d7",
    background: "#ffffff",
    color: "#202123",
    fontSize: "12px",
    fontWeight: "600",
    cursor: "pointer",
    padding: "6px 9px",
    borderRadius: "7px",
    fontFamily: "inherit",
  },

  actionIcon: {
    fontSize: "13px",
    lineHeight: "1",
  },

  syntaxHighlighter: {
    margin: 0,
    padding: "18px",
    borderRadius: 0,
    background: "#fafafa",
    overflowX: "auto",
  },

  executionPanel: {
    borderTop: "1px solid #e5e5e5",
    background: "#ffffff",
  },

  executionHeader: {
    minHeight: "38px",
    padding: "0 10px 0 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    flexWrap: "wrap",
    background: "#f7f7f7",
    borderBottom: "1px solid #e8e8e8",
  },

  executionTitle: {
    fontSize: "12px",
    fontWeight: "600",
    color: "#555555",
  },

  closeButton: {
    width: "30px",
    height: "30px",
    border: "none",
    borderRadius: "6px",
    background: "transparent",
    color: "#666666",
    fontSize: "20px",
    lineHeight: "1",
    cursor: "pointer",
  },

  outputFrame: {
    display: "block",
    width: "100%",
    height: "150px",
    border: "none",
    background: "#ffffff",
  },

  previewFrame: {
    display: "block",
    width: "100%",
    height: "320px",
    border: "none",
    background: "#ffffff",
  },

  executionTitleGroup: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    minWidth: 0,
  },

  executionActions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: "4px",
    flexWrap: "wrap",
  },

  panelActionButton: {
    border: "none",
    background: "transparent",
    color: "#555555",
    fontSize: "12px",
    fontWeight: "500",
    cursor: "pointer",
    padding: "6px 8px",
    borderRadius: "6px",
    fontFamily: "inherit",
  },

  statusDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#10a37f",
    flexShrink: 0,
  },

  previewDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#2563eb",
    flexShrink: 0,
  },

  expandedPreviewOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    padding: "24px",
    boxSizing: "border-box",
    background: "rgba(0, 0, 0, 0.58)",
    display: "flex",
    alignItems: "stretch",
    justifyContent: "center",
  },

  expandedPreviewContainer: {
    width: "100%",
    maxWidth: "1500px",
    height: "100%",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    background: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 24px 80px rgba(0, 0, 0, 0.28)",
  },

  expandedPreviewFrame: {
    display: "block",
    width: "100%",
    flex: 1,
    minHeight: 0,
    border: "none",
    background: "#ffffff",
  },


  blockquote: {
    margin: "16px 0",
    padding: "4px 0 4px 16px",
    borderLeft: "3px solid #d1d5db",
    color: "#555555",
  },

  link: {
    color: "#2563eb",
    textDecoration: "underline",
    textUnderlineOffset: "2px",
  },

  tableWrapper: {
    width: "100%",
    overflowX: "auto",
    margin: "18px 0",
    border: "1px solid #e5e5e5",
    borderRadius: "8px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
  },

  tableHead: {
    background: "#f7f7f7",
  },

  tableHeader: {
    padding: "10px 12px",
    borderBottom: "1px solid #dddddd",
    borderRight: "1px solid #eeeeee",
    textAlign: "left",
    fontWeight: "600",
  },

  tableCell: {
    padding: "10px 12px",
    borderBottom: "1px solid #eeeeee",
    borderRight: "1px solid #eeeeee",
    verticalAlign: "top",
  },

  hr: {
    border: 0,
    borderTop: "1px solid #e5e5e5",
    margin: "24px 0",
  },

  strong: {
    fontWeight: "650",
  },
};


export default MarkdownRenderer;
