# ============================================================
# VISION FALLBACK SERVICE
#
# Multi AI Response Comparator
#
# Purpose:
#   Provide backup Vision AI processing when a primary
#   image model fails because of temporary problems such as:
#
#   - 429 Rate Limit
#   - 500 Server Error
#   - 502 Bad Gateway
#   - 503 Service Unavailable
#   - 504 Gateway Timeout
#   - Connection timeout
#
# This service uses OpenRouter and sends both:
#   1. User prompt
#   2. Uploaded image
# ============================================================


import base64
import mimetypes
import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv


# ============================================================
# LOAD ENVIRONMENT
# ============================================================

load_dotenv()


# ============================================================
# CONFIGURATION
# ============================================================

OPENROUTER_API_KEY = os.getenv(
    "OPENROUTER_API_KEY"
)


OPENROUTER_URL = (
    "https://openrouter.ai/api/v1/chat/completions"
)


APP_URL = os.getenv(
    "APP_URL",
    "http://localhost:5173",
)


# ============================================================
# FALLBACK MODEL
# ============================================================

# This uses OpenRouter's free model router.
#
# OpenRouter will attempt to route the request to a
# compatible free model.

VISION_FALLBACK_MODEL = (
    "openrouter/free"
)


# ============================================================
# SUPPORTED IMAGE TYPES
# ============================================================

SUPPORTED_IMAGE_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
}


MAX_IMAGE_SIZE = (
    10 * 1024 * 1024
)


# ============================================================
# TEMPORARY ERROR KEYWORDS
# ============================================================

TEMPORARY_ERROR_KEYWORDS = [

    "429",

    "500",

    "502",

    "503",

    "504",

    "rate limit",

    "rate_limited",

    "resource_exhausted",

    "unavailable",

    "high demand",

    "overloaded",

    "timeout",

    "timed out",

    "connection error",

    "connection reset",

    "temporarily unavailable",

    "service unavailable",

    "gateway timeout",
]


# ============================================================
# CHECK TEMPORARY ERROR
# ============================================================

def is_temporary_vision_error(
    error,
) -> bool:
    """
    Check whether a Vision AI error is temporary.

    Temporary errors are eligible for fallback.
    """

    if error is None:
        return False


    error_text = str(
        error
    ).lower()


    for keyword in (
        TEMPORARY_ERROR_KEYWORDS
    ):

        if (
            keyword.lower()
            in error_text
        ):

            return True


    return False


# ============================================================
# VALIDATE IMAGE
# ============================================================

def validate_fallback_image(
    image_path: str,
):
    """
    Validate image before sending it to
    the fallback Vision model.
    """

    if not image_path:

        raise ValueError(
            "Image path is missing."
        )


    path = Path(
        image_path
    )


    if not path.exists():

        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )


    if not path.is_file():

        raise ValueError(
            "Image path does not point "
            "to a valid file."
        )


    file_size = (
        path.stat().st_size
    )


    if file_size <= 0:

        raise ValueError(
            "Uploaded image is empty."
        )


    if (
        file_size
        > MAX_IMAGE_SIZE
    ):

        raise ValueError(
            "Image is too large. "
            "Maximum size is 10 MB."
        )


    mime_type, _ = (
        mimetypes.guess_type(
            str(path)
        )
    )


    if (
        mime_type
        not in SUPPORTED_IMAGE_TYPES
    ):

        raise ValueError(
            "Unsupported image type. "
            "Use PNG, JPG/JPEG or WEBP."
        )


    return (
        path,
        mime_type,
    )


# ============================================================
# ENCODE IMAGE
# ============================================================

def encode_fallback_image(
    image_path: str,
):
    """
    Convert image into a Base64 data URL.
    """

    path, mime_type = (
        validate_fallback_image(
            image_path
        )
    )


    try:

        with open(
            path,
            "rb",
        ) as image_file:

            image_bytes = (
                image_file.read()
            )


    except OSError as error:

        raise RuntimeError(
            "Unable to read image for "
            "Vision fallback."
        ) from error


    if not image_bytes:

        raise RuntimeError(
            "Image contains no data."
        )


    encoded_image = (
        base64.b64encode(
            image_bytes
        )
        .decode(
            "utf-8"
        )
    )


    data_url = (
        f"data:{mime_type};"
        f"base64,{encoded_image}"
    )


    return (
        mime_type,
        data_url,
    )


# ============================================================
# PREPARE PROMPT
# ============================================================

def prepare_fallback_prompt(
    prompt: str,
):
    """
    Clean user prompt.
    """

    if isinstance(
        prompt,
        str,
    ):

        clean_prompt = (
            prompt.strip()
        )

    else:

        clean_prompt = ""


    if not clean_prompt:

        clean_prompt = (
            "Describe and analyze this "
            "image in detail."
        )


    return clean_prompt


# ============================================================
# CALL OPENROUTER VISION FALLBACK
# ============================================================

def call_openrouter_vision_fallback(
    prompt: str,
    image_path: str,
):
    """
    Send image + prompt to the OpenRouter
    fallback Vision model.
    """

    if not OPENROUTER_API_KEY:

        raise RuntimeError(
            "OPENROUTER_API_KEY "
            "is not configured."
        )


    clean_prompt = (
        prepare_fallback_prompt(
            prompt
        )
    )


    mime_type, data_url = (
        encode_fallback_image(
            image_path
        )
    )


    headers = {

        "Authorization":
            f"Bearer {OPENROUTER_API_KEY}",

        "Content-Type":
            "application/json",

        "HTTP-Referer":
            APP_URL,

        "X-Title":
            "Multi AI Response Comparator",
    }


    payload = {

        "model":
            VISION_FALLBACK_MODEL,

        "messages": [

            {
                "role":
                    "user",

                "content": [

                    {
                        "type":
                            "text",

                        "text":
                            clean_prompt,
                    },

                    {
                        "type":
                            "image_url",

                        "image_url": {

                            "url":
                                data_url,
                        },
                    },
                ],
            }
        ],

        "temperature":
            0.3,
    }


    try:

        response = requests.post(

            OPENROUTER_URL,

            headers=headers,

            json=payload,

            timeout=(
                10,
                60,
            ),
        )


    except requests.exceptions.Timeout as error:

        raise RuntimeError(
            "Vision fallback request "
            "timed out."
        ) from error


    except requests.exceptions.ConnectionError as error:

        raise RuntimeError(
            "Unable to connect to "
            "Vision fallback provider."
        ) from error


    except requests.exceptions.RequestException as error:

        raise RuntimeError(
            "Vision fallback request failed: "
            f"{error}"
        ) from error


    # ========================================================
    # HTTP ERROR
    # ========================================================

    if response.status_code != 200:

        error_text = (

            response.text[:1500]

            if response.text

            else
            "No error details returned."
        )


        raise RuntimeError(
            "Vision fallback API error "
            f"{response.status_code}: "
            f"{error_text}"
        )


    # ========================================================
    # JSON
    # ========================================================

    try:

        data = (
            response.json()
        )


    except ValueError as error:

        raise RuntimeError(
            "Vision fallback returned "
            "invalid JSON."
        ) from error


    # ========================================================
    # RESPONSE CHOICE
    # ========================================================

    choices = (
        data.get(
            "choices",
            [],
        )
    )


    if not choices:

        raise RuntimeError(
            "Vision fallback returned "
            "no response."
        )


    message = (
        choices[0]
        .get(
            "message",
            {},
        )
    )


    content = (
        message.get(
            "content",
            "",
        )
    )


    # ========================================================
    # HANDLE STRUCTURED CONTENT
    # ========================================================

    if isinstance(
        content,
        list,
    ):

        text_parts = []


        for item in content:

            if not isinstance(
                item,
                dict,
            ):

                continue


            if (
                item.get(
                    "type"
                )
                == "text"
            ):

                text = (
                    item.get(
                        "text",
                        "",
                    )
                )


                if text:

                    text_parts.append(
                        text
                    )


        content = (
            "\n".join(
                text_parts
            )
        )


    # ========================================================
    # FORCE STRING
    # ========================================================

    if not isinstance(
        content,
        str,
    ):

        content = str(
            content
            or ""
        )


    content = (
        content.strip()
    )


    if not content:

        raise RuntimeError(
            "Vision fallback returned "
            "an empty response."
        )


    return {

        "response":
            content,

        "actual_model":
            (
                data.get(
                    "model"
                )
                or
                VISION_FALLBACK_MODEL
            ),

        "provider":
            "OpenRouter",

        "mime_type":
            mime_type,
    }


# ============================================================
# MAIN FALLBACK FUNCTION
# ============================================================

def get_vision_fallback_response(
    prompt: str,
    image_path: str,
    original_model_id: str,
    original_model_name: str,
    original_error,
):
    """
    Main Vision fallback function.

    This function follows the same general structure
    as the normal text fallback service.

    Returns a standard result dictionary that can be
    consumed by main.py.
    """

    started_at = (
        time.perf_counter()
    )


    primary_error = str(
        original_error
    )


    print(
        "--------------------------------------"
    )

    print(
        "Vision fallback activated."
    )

    print(
        "Original model:",
        original_model_name,
    )

    print(
        "Original error:",
        primary_error,
    )

    print(
        "Fallback model:",
        VISION_FALLBACK_MODEL,
    )

    print(
        "--------------------------------------"
    )


    # ========================================================
    # ONLY FALL BACK FOR TEMPORARY ERRORS
    # ========================================================

    if not is_temporary_vision_error(
        original_error
    ):

        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        return {

            "model":
                original_model_name,

            "model_id":
                original_model_id,

            "status":
                "error",

            "response":
                None,

            "response_time":
                elapsed,

            "word_count":
                0,

            "error":
                primary_error,

            "fallback_used":
                False,

            "actual_model":
                None,

            "provider":
                None,

            "primary_error":
                primary_error,
        }


    # ========================================================
    # RUN FALLBACK
    # ========================================================

    try:

        fallback_result = (
            call_openrouter_vision_fallback(

                prompt=
                    prompt,

                image_path=
                    image_path,
            )
        )


        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        response_text = str(

            fallback_result.get(
                "response",
                "",
            )

        ).strip()


        if not response_text:

            raise RuntimeError(
                "Fallback Vision model "
                "returned an empty response."
            )


        print(
            "Vision fallback successful."
        )

        print(
            "Actual model:",
            fallback_result.get(
                "actual_model"
            ),
        )


        return {

            # Keep original comparison slot name.

            "model":
                original_model_name,

            "model_id":
                original_model_id,

            "status":
                "success",

            "response":
                response_text,

            "response_time":
                elapsed,

            "word_count":
                len(
                    response_text.split()
                ),

            "error":
                None,

            "fallback_used":
                True,

            "actual_model":
                fallback_result.get(
                    "actual_model"
                ),

            "provider":
                fallback_result.get(
                    "provider",
                    "OpenRouter",
                ),

            "primary_error":
                primary_error,
        }


    # ========================================================
    # FALLBACK ALSO FAILED
    # ========================================================

    except Exception as fallback_error:

        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        fallback_error_message = str(
            fallback_error
        )


        print(
            "Vision fallback failed:",
            fallback_error_message,
        )


        return {

            "model":
                original_model_name,

            "model_id":
                original_model_id,

            "status":
                "error",

            "response":
                None,

            "response_time":
                elapsed,

            "word_count":
                0,

            "error":
                (
                    "Primary Vision model failed: "
                    f"{primary_error} | "
                    "Fallback Vision model failed: "
                    f"{fallback_error_message}"
                ),

            "fallback_used":
                True,

            "actual_model":
                None,

            "provider":
                "OpenRouter",

            "primary_error":
                primary_error,

            "fallback_error":
                fallback_error_message,
        }