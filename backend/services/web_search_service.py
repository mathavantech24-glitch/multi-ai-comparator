"""
Web search service for the Multi AI Response Comparator.

Features:
- DuckDuckGo web search
- No API key required
- Search result normalization
- Full webpage content retrieval
- HTML cleaning
- Duplicate filtering
- Safe content limits
- Source metadata
- AI-ready grounded web context
"""

from __future__ import annotations

import html
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

import requests


# ============================================================
# CONFIGURATION
# ============================================================

SEARCH_URL = "https://html.duckduckgo.com/html/"

DEFAULT_MAX_RESULTS = int(
    os.getenv("WEB_SEARCH_MAX_RESULTS", "5")
)

REQUEST_TIMEOUT = float(
    os.getenv("WEB_SEARCH_TIMEOUT", "12")
)

PAGE_TIMEOUT = float(
    os.getenv("WEB_PAGE_TIMEOUT", "8")
)

MAX_CONTEXT_CHARS = int(
    os.getenv(
        "WEB_SEARCH_MAX_CONTEXT_CHARS",
        "16000",
    )
)

MAX_PAGE_CHARS = int(
    os.getenv(
        "WEB_SEARCH_MAX_PAGE_CHARS",
        "4500",
    )
)

MAX_DOWNLOAD_BYTES = int(
    os.getenv(
        "WEB_SEARCH_MAX_DOWNLOAD_BYTES",
        "2000000",
    )
)

MAX_WORKERS = int(
    os.getenv(
        "WEB_SEARCH_MAX_WORKERS",
        "4",
    )
)


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 "
        "(Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 "
        "(KHTML, like Gecko) "
        "Chrome/124.0 Safari/537.36"
    ),
    "Accept": (
        "text/html,application/xhtml+xml,"
        "application/xml;q=0.9,*/*;q=0.8"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}


# ============================================================
# TEXT CLEANING
# ============================================================


def _clean_text(value: Any) -> str:
    """
    Convert HTML/text into normalized plain text.
    """

    value = html.unescape(
        str(value or "")
    )

    value = re.sub(
        r"<[^>]+>",
        " ",
        value,
    )

    value = re.sub(
        r"\s+",
        " ",
        value,
    )

    return value.strip()


# ============================================================
# DUCKDUCKGO URL DECODER
# ============================================================


def _decode_duckduckgo_url(
    value: str,
) -> str:

    value = html.unescape(
        value or ""
    ).strip()

    if value.startswith("//"):
        value = "https:" + value

    try:

        parsed = urlparse(value)

        query = parse_qs(
            parsed.query
        )

        if (
            "uddg" in query
            and query["uddg"]
        ):
            return unquote(
                query["uddg"][0]
            )

    except Exception:
        pass

    return value


# ============================================================
# SEARCH RESULT PARSER
# ============================================================


def _parse_results(
    page: str,
    max_results: int,
) -> list[dict]:

    links = re.findall(
        (
            r'<a[^>]+'
            r'class="[^"]*result__a[^"]*"'
            r'[^>]+href="([^"]+)"'
            r'[^>]*>(.*?)</a>'
        ),
        page,
        flags=re.I | re.S,
    )

    snippets = re.findall(
        (
            r'<a[^>]+'
            r'class="[^"]*result__snippet[^"]*"'
            r'[^>]*>(.*?)</a>'
            r'|'
            r'<div[^>]+'
            r'class="[^"]*result__snippet[^"]*"'
            r'[^>]*>(.*?)</div>'
        ),
        page,
        flags=re.I | re.S,
    )

    normalized_snippets = [
        _clean_text(
            first or second
        )
        for first, second
        in snippets
    ]

    results = []

    seen_urls = set()

    for index, (
        raw_url,
        raw_title,
    ) in enumerate(links):

        url = (
            _decode_duckduckgo_url(
                raw_url
            )
        )

        title = _clean_text(
            raw_title
        )

        if not url or not title:
            continue

        if not url.startswith(
            (
                "http://",
                "https://",
            )
        ):
            continue

        # Remove URL fragments.
        url = url.split("#")[0]

        if url in seen_urls:
            continue

        seen_urls.add(url)

        parsed = urlparse(url)

        domain = (
            parsed.netloc
            .removeprefix("www.")
        )

        snippet = (
            normalized_snippets[index]
            if index
            < len(normalized_snippets)
            else ""
        )

        results.append(
            {
                "title": title,
                "url": url,
                "snippet": snippet,
                "domain": domain,

                # Full page fields.
                "page_content": "",
                "content_available": False,
                "content_error": None,
            }
        )

        if len(results) >= max_results:
            break

    return results


# ============================================================
# REMOVE UNWANTED HTML
# ============================================================


def _remove_unwanted_html(
    page: str,
) -> str:

    if not page:
        return ""

    # Remove comments.
    page = re.sub(
        r"<!--.*?-->",
        " ",
        page,
        flags=re.S,
    )

    # Remove scripts.
    page = re.sub(
        r"<script\b[^>]*>.*?</script>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Remove CSS.
    page = re.sub(
        r"<style\b[^>]*>.*?</style>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Remove SVG.
    page = re.sub(
        r"<svg\b[^>]*>.*?</svg>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Remove navigation.
    page = re.sub(
        r"<nav\b[^>]*>.*?</nav>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Remove footer.
    page = re.sub(
        r"<footer\b[^>]*>.*?</footer>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Remove forms.
    page = re.sub(
        r"<form\b[^>]*>.*?</form>",
        " ",
        page,
        flags=re.I | re.S,
    )

    # Add line breaks around useful blocks.
    page = re.sub(
        r"</?(?:p|div|article|section|"
        r"h1|h2|h3|h4|h5|h6|li|br)"
        r"\b[^>]*>",
        "\n",
        page,
        flags=re.I,
    )

    # Remove remaining tags.
    page = re.sub(
        r"<[^>]+>",
        " ",
        page,
    )

    page = html.unescape(page)

    # Remove excessive spaces.
    page = re.sub(
        r"[ \t]+",
        " ",
        page,
    )

    # Normalize newlines.
    page = re.sub(
        r"\n\s*\n+",
        "\n",
        page,
    )

    lines = []

    for line in page.splitlines():

        line = line.strip()

        if len(line) < 25:
            continue

        lines.append(line)

    return "\n".join(lines)


# ============================================================
# FETCH ONE WEBPAGE
# ============================================================


def fetch_webpage_content(
    url: str,
) -> dict:

    result = {
        "content": "",
        "available": False,
        "error": None,
    }

    if not url:
        result["error"] = (
            "URL is empty."
        )

        return result

    try:

        response = requests.get(
            url,
            headers=HEADERS,
            timeout=PAGE_TIMEOUT,
            allow_redirects=True,
            stream=True,
        )

        response.raise_for_status()

        content_type = (
            response.headers.get(
                "Content-Type",
                "",
            )
            .lower()
        )

        # Only process HTML pages.
        if (
            "text/html"
            not in content_type
            and
            "application/xhtml+xml"
            not in content_type
        ):

            result["error"] = (
                "Unsupported content type: "
                f"{content_type}"
            )

            return result

        chunks = []

        downloaded = 0

        for chunk in response.iter_content(
            chunk_size=16384
        ):

            if not chunk:
                continue

            downloaded += len(chunk)

            if (
                downloaded
                > MAX_DOWNLOAD_BYTES
            ):
                break

            chunks.append(chunk)

        raw = b"".join(chunks)

        encoding = (
            response.encoding
            or "utf-8"
        )

        try:

            page = raw.decode(
                encoding,
                errors="replace",
            )

        except LookupError:

            page = raw.decode(
                "utf-8",
                errors="replace",
            )

        content = (
            _remove_unwanted_html(
                page
            )
        )

        if not content:

            result["error"] = (
                "No readable page content."
            )

            return result

        # Keep prompt size controlled.
        content = content[
            :MAX_PAGE_CHARS
        ].strip()

        if not content:

            result["error"] = (
                "No usable page content."
            )

            return result

        result["content"] = content

        result["available"] = True

        return result

    except requests.RequestException as error:

        result["error"] = str(error)

        return result

    except Exception as error:

        result["error"] = str(error)

        return result


# ============================================================
# FETCH ALL SEARCH RESULT PAGES
# ============================================================


def enrich_results_with_page_content(
    results: list[dict],
) -> list[dict]:

    if not results:
        return []

    enriched = [
        dict(item)
        for item in results
    ]

    worker_count = max(
        1,
        min(
            MAX_WORKERS,
            len(enriched),
        ),
    )

    with ThreadPoolExecutor(
        max_workers=worker_count
    ) as executor:

        future_map = {
            executor.submit(
                fetch_webpage_content,
                item.get("url", ""),
            ): index
            for index, item
            in enumerate(enriched)
        }

        for future in as_completed(
            future_map
        ):

            index = future_map[
                future
            ]

            try:

                page_result = (
                    future.result()
                )

            except Exception as error:

                page_result = {
                    "content": "",
                    "available": False,
                    "error": str(error),
                }

            enriched[index][
                "page_content"
            ] = page_result.get(
                "content",
                "",
            )

            enriched[index][
                "content_available"
            ] = bool(
                page_result.get(
                    "available"
                )
            )

            enriched[index][
                "content_error"
            ] = page_result.get(
                "error"
            )

    return enriched


# ============================================================
# SEARCH WEB
# ============================================================


def search_web(
    query: str,
    max_results: int | None = None,
) -> dict:

    query = (
        query or ""
    ).strip()

    if not query:

        raise ValueError(
            "Web search query cannot be empty."
        )

    max_results = max(
        1,
        min(
            int(
                max_results
                or DEFAULT_MAX_RESULTS
            ),
            10,
        ),
    )

    started = (
        time.perf_counter()
    )

    try:

        response = requests.get(
            SEARCH_URL,
            params={
                "q": query,
            },
            headers=HEADERS,
            timeout=REQUEST_TIMEOUT,
        )

        response.raise_for_status()

        results = _parse_results(
            response.text,
            max_results,
        )

        # ================================================
        # READ ACTUAL WEBPAGES
        # ================================================

        if results:

            results = (
                enrich_results_with_page_content(
                    results
                )
            )

        elapsed = round(
            time.perf_counter()
            - started,
            3,
        )

        readable_pages = sum(
            1
            for item in results
            if item.get(
                "content_available"
            )
        )

        return {
            "enabled": True,

            "status":
                "success"
                if results
                else "no_results",

            "provider":
                "DuckDuckGo",

            "query":
                query,

            "result_count":
                len(results),

            "readable_pages":
                readable_pages,

            "search_time":
                elapsed,

            "results":
                results,

            "error":
                None,
        }

    except requests.RequestException as error:

        elapsed = round(
            time.perf_counter()
            - started,
            3,
        )

        return {
            "enabled": True,

            "status":
                "error",

            "provider":
                "DuckDuckGo",

            "query":
                query,

            "result_count":
                0,

            "readable_pages":
                0,

            "search_time":
                elapsed,

            "results":
                [],

            "error":
                str(error),
        }


# ============================================================
# BUILD AI WEB CONTEXT
# ============================================================


def build_web_context(
    query: str,
    search_result: dict,
) -> str:

    results = (
        search_result.get(
            "results"
        )
        or []
    )

    if not results:
        return ""

    parts = [
        "WEB SEARCH CONTEXT",
        f"Search query: {query}",
        "",
        (
            "The following information was retrieved "
            "from web search results and, where possible, "
            "the actual webpages."
        ),
        (
            "Use only information supported by these "
            "sources when making current or web-based claims."
        ),
        (
            "Cite supporting sources using [1], [2], etc. "
            "Do not invent facts, quotations, dates, or citations."
        ),
        "",
    ]

    for index, item in enumerate(
        results,
        start=1,
    ):

        title = (
            item.get(
                "title",
                "",
            )
            .strip()
        )

        url = (
            item.get(
                "url",
                "",
            )
            .strip()
        )

        domain = (
            item.get(
                "domain",
                "",
            )
            .strip()
        )

        snippet = (
            item.get(
                "snippet",
                "",
            )
            .strip()
        )

        page_content = (
            item.get(
                "page_content",
                "",
            )
            .strip()
        )

        parts.extend(
            [
                (
                    f"[{index}] "
                    f"{title}"
                ),
                f"URL: {url}",
                f"Source: {domain}",
            ]
        )

        if snippet:

            parts.append(
                f"Search snippet: {snippet}"
            )

        if page_content:

            parts.extend(
                [
                    "Webpage content:",
                    page_content,
                ]
            )

        else:

            parts.append(
                (
                    "Webpage content: "
                    "Unavailable. Use only "
                    "the search snippet above."
                )
            )

        parts.append("")

    context = "\n".join(
        parts
    ).strip()

    # Final global context safety limit.
    if (
        len(context)
        > MAX_CONTEXT_CHARS
    ):

        context = context[
            :MAX_CONTEXT_CHARS
        ].rstrip()

        context += (
            "\n\n"
            "[Web context truncated "
            "because of the configured "
            "context limit.]"
        )

    return context


# ============================================================
# PREPARE AI PROMPT
# ============================================================


def prepare_prompt_with_web_search(
    prompt: str,
    enabled: bool = False,
    max_results: int | None = None,
) -> tuple[str, dict]:

    prompt = (
        prompt or ""
    ).strip()

    if not enabled:

        return (
            prompt,
            {
                "enabled": False,
                "status": "disabled",
                "provider": None,
                "query": None,
                "result_count": 0,
                "readable_pages": 0,
                "search_time": 0,
                "results": [],
                "error": None,
            },
        )

    search_result = search_web(
        prompt,
        max_results=max_results,
    )

    context = build_web_context(
        prompt,
        search_result,
    )

    if not context:

        return (
            prompt,
            search_result,
        )

    ai_prompt = (
        "ORIGINAL USER REQUEST:\n"
        f"{prompt}\n\n"
        f"{context}\n\n"
        "INSTRUCTIONS:\n"
        "Answer the ORIGINAL USER REQUEST, not the web "
        "search context itself.\n"
        "Use retrieved webpage information when it is "
        "relevant.\n"
        "For factual claims based on web information, "
        "cite the corresponding source number such as "
        "[1] or [2].\n"
        "Do not invent sources.\n"
        "If the available sources do not establish a "
        "claim, clearly state the uncertainty.\n"
        "Prefer newer information when the user's "
        "question asks for current or latest information."
    )

    return (
        ai_prompt,
        search_result,
    )


# ============================================================
# STATUS
# ============================================================


def get_web_search_status() -> dict:

    return {
        "available": True,

        "provider":
            "DuckDuckGo",

        "api_key_required":
            False,

        "full_page_reading":
            True,

        "max_results":
            DEFAULT_MAX_RESULTS,

        "search_timeout":
            REQUEST_TIMEOUT,

        "page_timeout":
            PAGE_TIMEOUT,

        "max_page_chars":
            MAX_PAGE_CHARS,

        "max_context_chars":
            MAX_CONTEXT_CHARS,
    }