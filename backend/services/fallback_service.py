import os
import time
import requests

from dotenv import load_dotenv


load_dotenv()


OPENROUTER_API_KEY = os.getenv(
    "OPENROUTER_API_KEY"
)

OPENROUTER_URL = (
    "https://openrouter.ai/api/v1/chat/completions"
)


# ============================================================
# FALLBACK MODELS
# ============================================================

FALLBACK_MODELS = [
    "nvidia/nemotron-3-ultra-550b-a55b:free",
]


# ============================================================
# TEMPORARY ERRORS
# ============================================================

def is_temporary_error(error) -> bool:

    message = str(error).lower()

    temporary_terms = [
        "429",
        "rate limit",
        "rate-limited",
        "too many requests",
        "timeout",
        "timed out",
        "502",
        "503",
        "504",
        "temporarily unavailable",
        "provider returned error",
        "service unavailable",
        "upstream",
    ]

    return any(
        term in message
        for term in temporary_terms
    )


# ============================================================
# CALL OPENROUTER FALLBACK
# ============================================================

def call_openrouter_fallback(
    prompt: str,
    model: str,
):

    if not OPENROUTER_API_KEY:
        raise RuntimeError(
            "OPENROUTER_API_KEY is not configured."
        )

    headers = {
        "Authorization": (
            f"Bearer {OPENROUTER_API_KEY}"
        ),
        "Content-Type": "application/json",
    }

    payload = {
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": prompt,
            }
        ],
    }

    started = time.perf_counter()

    response = requests.post(
        OPENROUTER_URL,
        headers=headers,
        json=payload,
        timeout=90,
    )

    elapsed = round(
        time.perf_counter() - started,
        3,
    )

    if response.status_code != 200:

        raise RuntimeError(
            "Fallback API Error "
            f"{response.status_code}: "
            f"{response.text[:1000]}"
        )

    data = response.json()

    choices = data.get(
        "choices",
        [],
    )

    if not choices:
        raise RuntimeError(
            "Fallback model returned no response."
        )

    message = choices[0].get(
        "message",
        {},
    )

    content = message.get(
        "content",
        "",
    )

    if not content:
        raise RuntimeError(
            "Fallback model returned empty content."
        )

    actual_model = (
        data.get("model")
        or model
    )

    return {
        "response": content,
        "response_time": elapsed,
        "actual_model": actual_model,
    }


# ============================================================
# TRY FALLBACK MODELS
# ============================================================

def get_fallback_response(
    prompt: str,
    original_model_id: str,
    original_model_name: str,
    original_error,
):

    last_error = None

    for fallback_model in FALLBACK_MODELS:

        try:

            result = call_openrouter_fallback(
                prompt,
                fallback_model,
            )

            response_text = result[
                "response"
            ]

            return {
                "model": original_model_name,

                "model_id": original_model_id,

                "status": "success",

                "response": response_text,

                "response_time": result[
                    "response_time"
                ],

                "word_count": len(
                    response_text.split()
                ),

                "error": None,

                "fallback_used": True,

                "actual_model": result[
                    "actual_model"
                ],

                "primary_error": str(
                    original_error
                ),
            }

        except Exception as error:

            last_error = error

            continue

    return {
        "model": original_model_name,

        "model_id": original_model_id,

        "status": "error",

        "response": None,

        "response_time": 0,

        "word_count": 0,

        "error": (
            "Primary model failed and "
            "fallback model also failed. "
            f"Primary: {original_error}. "
            f"Fallback: {last_error}"
        ),

        "fallback_used": False,

        "actual_model": None,
    }