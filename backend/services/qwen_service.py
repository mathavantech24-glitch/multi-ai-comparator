import os
import time
import requests
from dotenv import load_dotenv

# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

QWEN_MODEL = "qwen/qwen3.8-27b"

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

# ============================================================
# CONFIGURATION
# ============================================================

REQUEST_TIMEOUT = 60
MAX_RETRIES = 2
RETRY_DELAYS = [2, 5]

# Retry these temporary errors
RETRY_STATUS_CODES = {
    408, 429, 500, 502, 503, 504
}


# ============================================================
# ERROR MESSAGE HELPER
# ============================================================

def get_openrouter_error(response):

    try:
        data = response.json()

        error = data.get("error", {})

        if isinstance(error, dict):
            message = error.get("message", "Unknown provider error")
            code = error.get("code", response.status_code)

            return f"HTTP {response.status_code} | {code}: {message}"

        return f"HTTP {response.status_code}: {error}"

    except (ValueError, AttributeError):
        return (
            f"HTTP {response.status_code}: "
            f"{response.text[:1000]}"
        )


# ============================================================
# QWEN RESPONSE
# ============================================================

def get_qwen_response(prompt: str) -> str:

    # --------------------------------------------------------
    # VALIDATE API KEY
    # --------------------------------------------------------

    if not OPENROUTER_API_KEY:
        raise Exception(
            "OPENROUTER_API_KEY is missing from the backend .env file."
        )

    # --------------------------------------------------------
    # VALIDATE PROMPT
    # --------------------------------------------------------

    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    prompt = prompt.strip()

    # --------------------------------------------------------
    # HEADERS
    # --------------------------------------------------------

    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://multi-ai-comparator-iota.vercel.app",
        "X-Title": "Multiple AI Comparison & Integrated AI Workspace"
    }

    # --------------------------------------------------------
    # REQUEST BODY
    # --------------------------------------------------------

    payload = {
        "model": QWEN_MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are a helpful AI assistant. "
                    "Answer the user's question clearly, "
                    "accurately, and concisely."
                )
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        "temperature": 0.7,
        "max_tokens": 1000
    }

    # --------------------------------------------------------
    # RETRY LOOP
    # --------------------------------------------------------

    total_attempts = MAX_RETRIES + 1

    for attempt in range(total_attempts):

        try:

            response = requests.post(
                OPENROUTER_URL,
                headers=headers,
                json=payload,
                timeout=REQUEST_TIMEOUT
            )

            # ------------------------------------------------
            # SUCCESS
            # ------------------------------------------------

            if response.status_code == 200:

                try:
                    data = response.json()
                except ValueError:
                    raise Exception(
                        "OpenRouter returned an invalid JSON response."
                    )

                # Check for provider errors inside the response
                if data.get("error"):
                    raise Exception(
                        f"Qwen provider error: {data['error']}"
                    )

                choices = data.get("choices", [])

                if not choices:
                    raise Exception(
                        "Qwen returned no response choices."
                    )

                message = choices[0].get("message", {})
                content = message.get("content")

                if isinstance(content, str) and content.strip():
                    return content.strip()

                raise Exception(
                    "Qwen returned an empty or unsupported response format."
                )

            # ------------------------------------------------
            # MODEL NOT FOUND
            # ------------------------------------------------

            if response.status_code == 404:

                error_details = get_openrouter_error(response)

                raise Exception(
                    "Qwen model request returned HTTP 404. "
                    "Check the model ID and OpenRouter availability. "
                    f"Provider details: {error_details}"
                )

            # ------------------------------------------------
            # AUTHENTICATION ERROR
            # ------------------------------------------------

            if response.status_code in (401, 403):

                raise Exception(
                    "OpenRouter authentication failed. "
                    "Check the OPENROUTER_API_KEY and account permissions. "
                    f"Provider details: {get_openrouter_error(response)}"
                )

            # ------------------------------------------------
            # TEMPORARY ERRORS
            # ------------------------------------------------

            if response.status_code in RETRY_STATUS_CODES:

                if attempt < MAX_RETRIES:

                    delay = RETRY_DELAYS[attempt]

                    print(
                        f"Qwen temporary API error "
                        f"({response.status_code}). "
                        f"Retrying in {delay} seconds. "
                        f"Attempt {attempt + 1}/{total_attempts}"
                    )

                    time.sleep(delay)
                    continue

                raise Exception(
                    "Qwen is temporarily unavailable after multiple attempts. "
                    f"Provider details: {get_openrouter_error(response)}"
                )

            # ------------------------------------------------
            # OTHER API ERRORS
            # ------------------------------------------------

            raise Exception(
                f"Qwen API request failed: "
                f"{get_openrouter_error(response)}"
            )

        # ----------------------------------------------------
        # TIMEOUT
        # ----------------------------------------------------

        except requests.exceptions.Timeout:

            if attempt < MAX_RETRIES:

                delay = RETRY_DELAYS[attempt]

                print(
                    f"Qwen request timed out. "
                    f"Retrying in {delay} seconds..."
                )

                time.sleep(delay)
                continue

            raise Exception(
                "Qwen request timed out after multiple attempts."
            )

        # ----------------------------------------------------
        # CONNECTION ERROR
        # ----------------------------------------------------

        except requests.exceptions.ConnectionError:

            if attempt < MAX_RETRIES:

                delay = RETRY_DELAYS[attempt]

                print(
                    f"Qwen connection error. "
                    f"Retrying in {delay} seconds..."
                )

                time.sleep(delay)
                continue

            raise Exception(
                "Unable to connect to OpenRouter. "
                "Check the backend internet connection."
            )

        # ----------------------------------------------------
        # OTHER REQUEST ERRORS
        # ----------------------------------------------------

        except requests.exceptions.RequestException as error:

            raise Exception(
                f"Qwen network error: {error}"
            ) from error

    raise Exception("Qwen request failed.")