import React, { useMemo } from "react";
import MarkdownRenderer from "./MarkdownRenderer";
import CitationPreview from "./CitationPreview";

const TOKEN_PREFIX = "CITATIONSOURCE";
const TOKEN_SUFFIX = "ENDCITATION";

function normalizeSources(sources) {
  if (!Array.isArray(sources)) return [];

  return sources
    .map((source, index) => {
      if (!source || typeof source !== "object") return null;

      const url = typeof source.url === "string" ? source.url.trim() : "";
      const title = typeof source.title === "string" ? source.title.trim() : "";
      let domain = typeof source.domain === "string" ? source.domain.trim() : "";

      if (!domain && url) {
        try {
          domain = new URL(url).hostname.replace(/^www\./i, "");
        } catch {
          domain = "";
        }
      }

      return {
        ...source,
        citationNumber: index + 1,
        url,
        title: title || domain || `Source ${index + 1}`,
        domain,
      };
    })
    .filter(Boolean);
}

function parseCitationNumbers(value, sourceCount) {
  if (!value) return [];

  const numbers = [];

  String(value)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const range = part.match(/^(\d+)\s*-\s*(\d+)$/);

      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);

        if (Math.abs(end - start) <= 20) {
          const step = start <= end ? 1 : -1;
          for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
            numbers.push(i);
          }
        }
        return;
      }

      if (/^\d+$/.test(part)) {
        numbers.push(Number(part));
      }
    });

  return [
    ...new Set(
      numbers.filter(
        (number) =>
          Number.isInteger(number) &&
          number >= 1 &&
          number <= sourceCount
      )
    ),
  ];
}

function prepareCitationMarkdown(content, sourceCount) {
  if (!content || sourceCount <= 0) return content || "";

  return String(content).replace(
    /\[((?:\d+\s*(?:,\s*\d+)*|\d+\s*-\s*\d+))\]/g,
    (original, citationBody) => {
      const numbers = parseCitationNumbers(citationBody, sourceCount);
      if (!numbers.length) return original;
      return `${TOKEN_PREFIX}${numbers.join("-")}${TOKEN_SUFFIX}`;
    }
  );
}

function CitationGroup({ numbers, sources }) {
  if (!Array.isArray(numbers) || !numbers.length) return null;

  return (
    <span className="citation-group" aria-label="Sources">
      {numbers.map((number, index) => {
        const source = sources[number - 1];

        return (
          <React.Fragment key={`${number}-${index}`}>
            {source ? (
              <CitationPreview number={number} source={source} />
            ) : (
              <span className="citation-fallback">[{number}]</span>
            )}

            {index < numbers.length - 1 && (
              <span className="citation-separator" aria-hidden="true">
                ,
              </span>
            )}
          </React.Fragment>
        );
      })}
    </span>
  );
}

function CitationMarkdownContent({ content, sources }) {
  const tokenRegex = /CITATIONSOURCE([\d-]+)ENDCITATION/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const markdown = content.slice(lastIndex, match.index);
      if (markdown) {
        parts.push(
          <MarkdownRenderer
            key={`markdown-${lastIndex}`}
            content={markdown}
          />
        );
      }
    }

    const numbers = match[1]
      .split("-")
      .map(Number)
      .filter(Number.isInteger);

    parts.push(
      <CitationGroup
        key={`citation-${match.index}`}
        numbers={numbers}
        sources={sources}
      />
    );

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    const markdown = content.slice(lastIndex);
    if (markdown) {
      parts.push(
        <MarkdownRenderer
          key={`markdown-${lastIndex}`}
          content={markdown}
        />
      );
    }
  }

  if (!parts.length) {
    return <MarkdownRenderer content={content} />;
  }

  return <div className="citation-markdown-content">{parts}</div>;
}

function CitationText({
  content = "",
  sources = [],
  className = "",
}) {
  const normalizedSources = useMemo(
    () => normalizeSources(sources),
    [sources]
  );

  const processedContent = useMemo(
    () => prepareCitationMarkdown(content, normalizedSources.length),
    [content, normalizedSources.length]
  );

  return (
    <div className={`citation-text ${className}`.trim()}>
      {normalizedSources.length ? (
        <CitationMarkdownContent
          content={processedContent}
          sources={normalizedSources}
        />
      ) : (
        <MarkdownRenderer content={content} />
      )}

      <style>{`
        .citation-text {
          width: 100%;
          min-width: 0;
        }

        .citation-markdown-content {
          width: 100%;
          min-width: 0;
        }

        .citation-group {
          display: inline-flex;
          align-items: center;
          gap: 1px;
          margin: 0 2px;
          vertical-align: baseline;
        }

        .citation-separator {
          opacity: 0.5;
          font-size: 11px;
        }

        .citation-fallback {
          font-size: 11px;
          opacity: 0.7;
        }
      `}</style>
    </div>
  );
}

export default CitationText;
