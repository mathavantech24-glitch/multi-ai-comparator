import {
  useEffect,
  useState,
} from "react";


function SearchIcon({
  size = 16,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="11"
        cy="11"
        r="7"
        stroke="currentColor"
        strokeWidth="2"
      />

      <path
        d="M16.5 16.5L21 21"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}


function GlobeIcon({
  size = 17,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <path
        d="M3.5 12H20.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <path
        d="
          M12 3
          C14.5 5.5
          15.5 8.5
          15.5 12
          C15.5 15.5
          14.5 18.5
          12 21
        "
        stroke="currentColor"
        strokeWidth="1.8"
      />

      <path
        d="
          M12 3
          C9.5 5.5
          8.5 8.5
          8.5 12
          C8.5 15.5
          9.5 18.5
          12 21
        "
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}


function CheckIcon({
  size = 15,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 12.5L9.5 17L19 7"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


function CloseIcon({
  size = 14,
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 6L18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <path
        d="M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}


function WebSearchToggle({
  enabled = false,

  onChange,

  disabled = false,

  compact = false,

  showDescription = true,

  className = "",
}) {
  const [
    internalEnabled,
    setInternalEnabled,
  ] = useState(
    Boolean(enabled)
  );


  useEffect(() => {
    setInternalEnabled(
      Boolean(enabled)
    );
  }, [
    enabled,
  ]);


  const handleToggle = () => {
    if (disabled) {
      return;
    }

    const nextValue =
      !internalEnabled;

    setInternalEnabled(
      nextValue
    );

    if (
      typeof onChange ===
      "function"
    ) {
      onChange(
        nextValue
      );
    }
  };


  if (compact) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={
          `web-search-compact ${
            internalEnabled
              ? "active"
              : ""
          } ${className}`
        }
        aria-pressed={
          internalEnabled
        }
        title={
          internalEnabled
            ? "Web search enabled"
            : "Search the web"
        }
      >
        <GlobeIcon />

        <span>
          Search
        </span>

        {internalEnabled && (
          <span className="web-search-compact-check">
            <CheckIcon
              size={12}
            />
          </span>
        )}
      </button>
    );
  }


  return (
    <div
      className={
        `web-search-toggle ${
          internalEnabled
            ? "enabled"
            : ""
        } ${disabled
          ? "disabled"
          : ""
        } ${className}`
      }
    >
      <button
        type="button"
        className="web-search-toggle-main"
        onClick={handleToggle}
        disabled={disabled}
        aria-pressed={
          internalEnabled
        }
      >
        <span className="web-search-icon">
          {internalEnabled
            ? (
              <GlobeIcon
                size={18}
              />
            )
            : (
              <SearchIcon
                size={18}
              />
            )}
        </span>


        <span className="web-search-copy">
          <strong>
            Search the web
          </strong>

          {showDescription && (
            <span>
              {internalEnabled
                ? (
                  "Web search will be used for your next message."
                )
                : (
                  "Use current information from the internet."
                )}
            </span>
          )}
        </span>


        <span
          className={
            `web-search-switch ${
              internalEnabled
                ? "on"
                : ""
            }`
          }
          aria-hidden="true"
        >
          <span />
        </span>
      </button>


      {internalEnabled && (
        <div className="web-search-enabled-bar">
          <span className="web-search-enabled-check">
            <CheckIcon
              size={13}
            />
          </span>

          <span>
            Web search enabled
          </span>


          <button
            type="button"
            className="web-search-disable"
            onClick={handleToggle}
            disabled={disabled}
            aria-label="Disable web search"
          >
            <CloseIcon />
          </button>
        </div>
      )}


      <style>
        {`
          .web-search-toggle {
            width: 100%;
            box-sizing: border-box;
            overflow: hidden;

            border:
              1px solid
              rgba(127, 127, 127, 0.20);

            border-radius: 12px;

            background:
              rgba(127, 127, 127, 0.035);

            transition:
              border-color 160ms ease,
              background 160ms ease,
              box-shadow 160ms ease;
          }


          .web-search-toggle.enabled {
            border-color:
              rgba(59, 130, 246, 0.34);

            background:
              rgba(59, 130, 246, 0.055);

            box-shadow:
              0 0 0 1px
              rgba(59, 130, 246, 0.025);
          }


          .web-search-toggle.disabled {
            opacity: 0.55;
          }


          .web-search-toggle-main {
            width: 100%;

            display: grid;

            grid-template-columns:
              34px
              minmax(0, 1fr)
              auto;

            align-items: center;

            gap: 10px;

            padding:
              10px 11px;

            border: 0;

            background:
              transparent;

            color:
              inherit;

            text-align:
              left;

            font:
              inherit;

            cursor:
              pointer;
          }


          .web-search-toggle-main:disabled {
            cursor:
              default;
          }


          .web-search-icon {
            width: 34px;
            height: 34px;

            display: flex;

            align-items: center;
            justify-content: center;

            border-radius: 9px;

            background:
              rgba(127, 127, 127, 0.10);

            color:
              inherit;

            transition:
              background 160ms ease,
              color 160ms ease;
          }


          .web-search-toggle.enabled
          .web-search-icon {
            background:
              rgba(59, 130, 246, 0.12);

            color:
              rgb(37, 99, 235);
          }


          .web-search-copy {
            min-width: 0;

            display: flex;

            flex-direction: column;

            gap: 2px;
          }


          .web-search-copy strong {
            overflow: hidden;

            color:
              inherit;

            font-size: 12px;

            font-weight: 700;

            line-height: 1.35;

            text-overflow:
              ellipsis;

            white-space:
              nowrap;
          }


          .web-search-copy > span {
            color:
              inherit;

            opacity: 0.58;

            font-size: 10px;

            line-height: 1.45;
          }


          .web-search-switch {
            position: relative;

            width: 34px;
            height: 19px;

            flex-shrink: 0;

            border-radius:
              999px;

            background:
              rgba(127, 127, 127, 0.25);

            transition:
              background 160ms ease;
          }


          .web-search-switch > span {
            position: absolute;

            top: 3px;
            left: 3px;

            width: 13px;
            height: 13px;

            border-radius:
              50%;

            background:
              #ffffff;

            box-shadow:
              0 1px 3px
              rgba(0, 0, 0, 0.20);

            transition:
              transform 160ms ease;
          }


          .web-search-switch.on {
            background:
              rgb(37, 99, 235);
          }


          .web-search-switch.on > span {
            transform:
              translateX(15px);
          }


          .web-search-enabled-bar {
            min-height: 30px;

            display: flex;

            align-items: center;

            gap: 6px;

            padding:
              0 9px
              0 11px;

            border-top:
              1px solid
              rgba(59, 130, 246, 0.14);

            background:
              rgba(59, 130, 246, 0.055);

            color:
              rgb(37, 99, 235);

            font-size:
              10px;

            font-weight:
              700;
          }


          .web-search-enabled-check {
            width: 17px;
            height: 17px;

            display: flex;

            align-items: center;
            justify-content: center;

            border-radius:
              50%;

            background:
              rgba(59, 130, 246, 0.12);
          }


          .web-search-disable {
            width: 24px;
            height: 24px;

            margin-left:
              auto;

            display: flex;

            align-items: center;
            justify-content: center;

            border: 0;

            border-radius:
              50%;

            background:
              transparent;

            color:
              inherit;

            cursor:
              pointer;
          }


          .web-search-disable:hover {
            background:
              rgba(59, 130, 246, 0.10);
          }


          /*
           * Compact version for the
           * Workspace composer/tools row.
           */

          .web-search-compact {
            min-height: 34px;

            display: inline-flex;

            align-items: center;

            gap: 6px;

            padding:
              0 10px;

            border:
              1px solid
              rgba(127, 127, 127, 0.22);

            border-radius:
              999px;

            background:
              transparent;

            color:
              inherit;

            font:
              inherit;

            font-size:
              11px;

            font-weight:
              650;

            cursor:
              pointer;

            transition:
              background 150ms ease,
              border-color 150ms ease,
              color 150ms ease;
          }


          .web-search-compact:hover:not(:disabled) {
            background:
              rgba(127, 127, 127, 0.08);
          }


          .web-search-compact.active {
            border-color:
              rgba(59, 130, 246, 0.34);

            background:
              rgba(59, 130, 246, 0.10);

            color:
              rgb(37, 99, 235);
          }


          .web-search-compact:disabled {
            opacity: 0.5;

            cursor:
              default;
          }


          .web-search-compact-check {
            width: 17px;
            height: 17px;

            display: flex;

            align-items: center;
            justify-content: center;

            border-radius:
              50%;

            background:
              rgba(59, 130, 246, 0.13);
          }


          @media
          (max-width: 560px) {

            .web-search-copy > span {
              display: none;
            }


            .web-search-toggle-main {
              grid-template-columns:
                32px
                minmax(0, 1fr)
                auto;

              padding:
                9px;
            }


            .web-search-icon {
              width: 32px;
              height: 32px;
            }


            .web-search-compact {
              min-height: 32px;

              padding:
                0 9px;
            }
          }
        `}
      </style>
    </div>
  );
}


export default WebSearchToggle;