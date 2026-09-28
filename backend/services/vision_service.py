# ============================================================
# VISION SERVICE
#
# Multi AI Response Comparator
#
# Features:
#   - Gemini Vision
#   - OpenRouter Vision
#   - Parallel image comparison
#   - Gemini temporary-error fallback
#   - 429 / 503 / timeout recovery
#   - Backward-compatible single Vision function
# ============================================================


import base64
import mimetypes
import os
import time

from concurrent.futures import (
    ThreadPoolExecutor,
    as_completed,
)

from pathlib import Path

import requests

from dotenv import load_dotenv

from google import genai
from google.genai import types


# ============================================================
# VISION FALLBACK SERVICE
# ============================================================

from services.vision_fallback_service import (
    get_vision_fallback_response,
    is_temporary_vision_error,
)


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()


# ============================================================
# API KEYS
# ============================================================

GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY"
)

OPENROUTER_API_KEY = os.getenv(
    "OPENROUTER_API_KEY"
)


# ============================================================
# APPLICATION
# ============================================================

APP_URL = os.getenv(
    "APP_URL",
    "http://localhost:5173",
)


# ============================================================
# MODELS
# ============================================================

GEMINI_VISION_MODEL = (
    "gemini-3.8-flash"
)


OPENROUTER_VISION_MODEL = (
    "openrouter/free"
)


OPENROUTER_URL = (
    "https://openrouter.ai/api/v1/chat/completions"
)


# ============================================================
# IMAGE CONFIGURATION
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
# IMAGE VALIDATION
# ============================================================

def validate_image(
    image_path: str,
) -> tuple[str, bytes]:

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
            "Image path is not a valid file."
        )


    file_size = (
        path.stat().st_size
    )


    if file_size <= 0:

        raise ValueError(
            "The uploaded image is empty."
        )


    if file_size > MAX_IMAGE_SIZE:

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
            "Unable to read image."
        ) from error


    if not image_bytes:

        raise ValueError(
            "Image contains no data."
        )


    return (
        mime_type,
        image_bytes,
    )


# ============================================================
# BASE64 ENCODING
# ============================================================

def encode_image(
    image_path: str,
) -> tuple[str, str]:

    mime_type, image_bytes = (
        validate_image(
            image_path
        )
    )


    encoded = (
        base64.b64encode(
            image_bytes
        )
        .decode(
            "utf-8"
        )
    )


    return (
        mime_type,
        encoded,
    )


# ============================================================
# PROMPT
# ============================================================

def prepare_prompt(
    prompt: str,
) -> str:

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
# GEMINI VISION
# ============================================================

def get_gemini_vision_response(
    prompt: str,
    image_path: str,
):
    """
    Direct Gemini Vision request.

    This function itself does NOT perform fallback.

    Fallback is handled by run_gemini_safe().
    """

    started_at = (
        time.perf_counter()
    )


    if not GEMINI_API_KEY:

        raise RuntimeError(
            "GEMINI_API_KEY is not configured."
        )


    # --------------------------------------------------------
    # IMAGE
    # --------------------------------------------------------

    mime_type, image_bytes = (
        validate_image(
            image_path
        )
    )


    # --------------------------------------------------------
    # PROMPT
    # --------------------------------------------------------

    clean_prompt = (
        prepare_prompt(
            prompt
        )
    )


    try:

        client = genai.Client(
            api_key=
                GEMINI_API_KEY
        )


        response = (
            client.models.generate_content(

                model=
                    GEMINI_VISION_MODEL,

                contents=[

                    types.Part.from_text(
                        text=
                            clean_prompt
                    ),

                    types.Part.from_bytes(
                        data=
                            image_bytes,

                        mime_type=
                            mime_type,
                    ),
                ],

                config=
                    types.GenerateContentConfig(

                        automatic_function_calling=
                            types.AutomaticFunctionCallingConfig(
                                disable=True
                            )
                    ),
            )
        )


        content = ""


        if response:

            try:

                content = (
                    response.text
                    or ""
                )

            except Exception:

                content = ""


        content = (
            content.strip()
        )


        if not content:

            raise RuntimeError(
                "Gemini Vision returned "
                "an empty response."
            )


        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        return {

            "model":
                "Gemini Vision",

            "model_id":
                "gemini_vision",

            "provider":
                "Google Gemini",

            "actual_model":
                GEMINI_VISION_MODEL,

            "status":
                "success",

            "response":
                content,

            "response_time":
                elapsed,

            "word_count":
                len(
                    content.split()
                ),

            "error":
                None,

            "fallback_used":
                False,

            "primary_error":
                None,
        }


    except Exception as error:

        raise RuntimeError(
            "Gemini Vision error: "
            f"{error}"
        ) from error


# ============================================================
# OPENROUTER VISION
# ============================================================

def get_openrouter_vision_response(
    prompt: str,
    image_path: str,
):
    """
    Direct OpenRouter Vision request.
    """

    started_at = (
        time.perf_counter()
    )


    if not OPENROUTER_API_KEY:

        raise RuntimeError(
            "OPENROUTER_API_KEY "
            "is not configured."
        )


    # --------------------------------------------------------
    # IMAGE
    # --------------------------------------------------------

    mime_type, encoded_image = (
        encode_image(
            image_path
        )
    )


    # --------------------------------------------------------
    # PROMPT
    # --------------------------------------------------------

    clean_prompt = (
        prepare_prompt(
            prompt
        )
    )


    # --------------------------------------------------------
    # DATA URL
    # --------------------------------------------------------

    data_url = (
        f"data:{mime_type};"
        f"base64,{encoded_image}"
    )


    # --------------------------------------------------------
    # HEADERS
    # --------------------------------------------------------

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


    # --------------------------------------------------------
    # REQUEST
    # --------------------------------------------------------

    payload = {

        "model":
            OPENROUTER_VISION_MODEL,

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

            headers=
                headers,

            json=
                payload,

            timeout=(
                10,
                60,
            ),
        )


    except requests.exceptions.Timeout as error:

        raise RuntimeError(
            "OpenRouter Vision request "
            "timed out."
        ) from error


    except requests.exceptions.ConnectionError as error:

        raise RuntimeError(
            "Unable to connect to "
            "OpenRouter Vision."
        ) from error


    except requests.exceptions.RequestException as error:

        raise RuntimeError(
            "OpenRouter Vision request failed: "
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
            "OpenRouter Vision API Error "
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
            "OpenRouter Vision returned "
            "invalid JSON."
        ) from error


    # ========================================================
    # CHOICES
    # ========================================================

    choices = (
        data.get(
            "choices",
            [],
        )
    )


    if not choices:

        raise RuntimeError(
            "OpenRouter Vision returned "
            "no response choices."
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
    # STRUCTURED CONTENT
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
    # NORMALIZE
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
            "OpenRouter Vision returned "
            "an empty response."
        )


    elapsed = round(

        time.perf_counter()
        - started_at,

        3,
    )


    return {

        "model":
            "OpenRouter Vision",

        "model_id":
            "openrouter_vision",

        "provider":
            "OpenRouter",

        "actual_model":
            (
                data.get(
                    "model"
                )

                or

                OPENROUTER_VISION_MODEL
            ),

        "status":
            "success",

        "response":
            content,

        "response_time":
            elapsed,

        "word_count":
            len(
                content.split()
            ),

        "error":
            None,

        "fallback_used":
            False,

        "primary_error":
            None,
    }


# ============================================================
# GEMINI SAFE RUNNER
# ============================================================

def run_gemini_safe(
    prompt: str,
    image_path: str,
):
    """
    Run Gemini Vision.

    If Gemini experiences a TEMPORARY error:
        429
        500
        502
        503
        504
        timeout
        high demand

    activate Vision fallback.
    """

    started_at = (
        time.perf_counter()
    )


    print(
        "Vision AI: Gemini started..."
    )


    try:

        # ====================================================
        # PRIMARY GEMINI REQUEST
        # ====================================================

        result = (
            get_gemini_vision_response(

                prompt=
                    prompt,

                image_path=
                    image_path,
            )
        )


        print(
            "Vision AI: Gemini success."
        )


        return result


    except Exception as error:

        primary_error = str(
            error
        )


        print(
            "Gemini Vision failed:",
            primary_error,
        )


        # ====================================================
        # TEMPORARY ERROR
        # ====================================================

        if is_temporary_vision_error(
            error
        ):

            print(
                "Gemini Vision temporary "
                "error detected."
            )


            print(
                "Trying Vision fallback..."
            )


            fallback_result = (
                get_vision_fallback_response(

                    prompt=
                        prompt,

                    image_path=
                        image_path,

                    original_model_id=
                        "gemini_vision",

                    original_model_name=
                        "Gemini Vision",

                    original_error=
                        error,
                )
            )


            # ------------------------------------------------
            # FALLBACK SUCCESS
            # ------------------------------------------------

            if (
                fallback_result.get(
                    "status"
                )
                == "success"
            ):

                print(
                    "Gemini Vision fallback "
                    "successful."
                )


                print(
                    "Fallback actual model:",
                    fallback_result.get(
                        "actual_model"
                    ),
                )


                return (
                    fallback_result
                )


            # ------------------------------------------------
            # FALLBACK FAILED
            # ------------------------------------------------

            print(
                "Gemini Vision fallback "
                "also failed."
            )


            return (
                fallback_result
            )


        # ====================================================
        # PERMANENT ERROR
        # ====================================================

        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        print(
            "Gemini Vision error is not "
            "temporary. Fallback skipped."
        )


        return {

            "model":
                "Gemini Vision",

            "model_id":
                "gemini_vision",

            "provider":
                "Google Gemini",

            "actual_model":
                GEMINI_VISION_MODEL,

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

            "primary_error":
                primary_error,
        }


# ============================================================
# OPENROUTER SAFE RUNNER
# ============================================================

def run_openrouter_safe(
    prompt: str,
    image_path: str,
):
    """
    Run the normal OpenRouter Vision comparison slot.

    We intentionally do NOT call the same OpenRouter fallback
    again if this slot fails. Doing that would duplicate the
    same provider in the comparison.
    """

    started_at = (
        time.perf_counter()
    )


    print(
        "Vision AI: OpenRouter started..."
    )


    try:

        result = (
            get_openrouter_vision_response(

                prompt=
                    prompt,

                image_path=
                    image_path,
            )
        )


        print(
            "Vision AI: OpenRouter success."
        )


        return result


    except Exception as error:

        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )


        error_message = str(
            error
        )


        print(
            "OpenRouter Vision failed:",
            error_message,
        )


        status = "error"


        if (
            "429"
            in error_message
        ):

            status = (
                "rate_limited"
            )


        return {

            "model":
                "OpenRouter Vision",

            "model_id":
                "openrouter_vision",

            "provider":
                "OpenRouter",

            "actual_model":
                OPENROUTER_VISION_MODEL,

            "status":
                status,

            "response":
                None,

            "response_time":
                elapsed,

            "word_count":
                0,

            "error":
                error_message,

            "fallback_used":
                False,

            "primary_error":
                error_message,
        }


# ============================================================
# MULTI-AI VISION COMPARISON
# ============================================================

def get_vision_responses(
    prompt: str,
    image_path: str,
):
    """
    Run:

        Gemini Vision
              +
        OpenRouter Vision

    in parallel.

    Gemini has temporary-error fallback support.

    OpenRouter remains an independent comparison slot.
    """

    started_at = (
        time.perf_counter()
    )


    print(
        "======================================"
    )

    print(
        "Starting Multi-AI Vision Comparison"
    )

    print(
        "======================================"
    )


    results = []

    jobs = {}


    # ========================================================
    # PARALLEL EXECUTION
    # ========================================================

    with ThreadPoolExecutor(
        max_workers=2
    ) as executor:


        # ----------------------------------------------------
        # GEMINI
        # ----------------------------------------------------

        if GEMINI_API_KEY:

            future = (
                executor.submit(

                    run_gemini_safe,

                    prompt,

                    image_path,
                )
            )


            jobs[
                future
            ] = "Gemini Vision"


        else:

            results.append(

                {
                    "model":
                        "Gemini Vision",

                    "model_id":
                        "gemini_vision",

                    "provider":
                        "Google Gemini",

                    "actual_model":
                        GEMINI_VISION_MODEL,

                    "status":
                        "error",

                    "response":
                        None,

                    "response_time":
                        0,

                    "word_count":
                        0,

                    "error":
                        (
                            "GEMINI_API_KEY "
                            "is not configured."
                        ),

                    "fallback_used":
                        False,

                    "primary_error":
                        (
                            "GEMINI_API_KEY "
                            "is not configured."
                        ),
                }
            )


        # ----------------------------------------------------
        # OPENROUTER
        # ----------------------------------------------------

        if OPENROUTER_API_KEY:

            future = (
                executor.submit(

                    run_openrouter_safe,

                    prompt,

                    image_path,
                )
            )


            jobs[
                future
            ] = "OpenRouter Vision"


        else:

            results.append(

                {
                    "model":
                        "OpenRouter Vision",

                    "model_id":
                        "openrouter_vision",

                    "provider":
                        "OpenRouter",

                    "actual_model":
                        OPENROUTER_VISION_MODEL,

                    "status":
                        "error",

                    "response":
                        None,

                    "response_time":
                        0,

                    "word_count":
                        0,

                    "error":
                        (
                            "OPENROUTER_API_KEY "
                            "is not configured."
                        ),

                    "fallback_used":
                        False,

                    "primary_error":
                        (
                            "OPENROUTER_API_KEY "
                            "is not configured."
                        ),
                }
            )


        # ====================================================
        # COLLECT RESULTS
        # ====================================================

        for future in (
            as_completed(
                jobs
            )
        ):

            provider_name = (
                jobs[
                    future
                ]
            )


            try:

                result = (
                    future.result()
                )


            except Exception as error:

                error_message = str(
                    error
                )


                result = {

                    "model":
                        provider_name,

                    "model_id":
                        (
                            "gemini_vision"

                            if
                            provider_name
                            == "Gemini Vision"

                            else
                            "openrouter_vision"
                        ),

                    "provider":
                        provider_name,

                    "actual_model":
                        None,

                    "status":
                        "error",

                    "response":
                        None,

                    "response_time":
                        0,

                    "word_count":
                        0,

                    "error":
                        error_message,

                    "fallback_used":
                        False,

                    "primary_error":
                        error_message,
                }


            results.append(
                result
            )


    # ========================================================
    # STABLE DISPLAY ORDER
    # ========================================================

    display_order = {

        "Gemini Vision":
            0,

        "OpenRouter Vision":
            1,
    }


    results.sort(

        key=lambda item:

            display_order.get(

                item.get(
                    "model"
                ),

                99,
            )
    )


    # ========================================================
    # SUMMARY
    # ========================================================

    elapsed = round(

        time.perf_counter()
        - started_at,

        3,
    )


    success_count = sum(

        1

        for result
        in results

        if (
            result.get(
                "status"
            )
            == "success"
        )
    )


    fallback_count = sum(

        1

        for result
        in results

        if result.get(
            "fallback_used",
            False,
        )
    )


    print(
        "======================================"
    )

    print(
        "Vision comparison complete."
    )


    print(
        "Successful models:",
        f"{success_count}/{len(results)}",
    )


    print(
        "Fallbacks used:",
        fallback_count,
    )


    print(
        "Total comparison time:",
        f"{elapsed}s",
    )


    print(
        "======================================"
    )


    return results


# ============================================================
# BACKWARD-COMPATIBLE SINGLE VISION FUNCTION
# ============================================================

def get_vision_response(
    prompt: str,
    image_path: str,
):
    """
    Used by the existing /chat image flow.

    Behaviour:

        Gemini
          ↓
        success
          OR
        temporary failure
          ↓
        Vision fallback
          OR
        OpenRouter fallback

    This keeps the existing single-image chat working.
    """

    started_at = (
        time.perf_counter()
    )


    # ========================================================
    # GEMINI FIRST
    # ========================================================

    if GEMINI_API_KEY:

        result = (
            run_gemini_safe(

                prompt=
                    prompt,

                image_path=
                    image_path,
            )
        )


        if (
            result.get(
                "status"
            )
            == "success"
        ):

            return result


        gemini_error = (
            result.get(
                "error"
            )
        )


    else:

        gemini_error = (
            "GEMINI_API_KEY "
            "is not configured."
        )


    # ========================================================
    # IMPORTANT
    #
    # If Gemini's fallback already used OpenRouter and failed,
    # do not unnecessarily call it repeatedly.
    # ========================================================

    if (
        result.get(
            "fallback_used",
            False,
        )
        if GEMINI_API_KEY
        else False
    ):

        raise RuntimeError(

            "Vision AI failed. "
            f"{result.get('error')}"
        )


    # ========================================================
    # OPENROUTER SECONDARY
    # ========================================================

    if OPENROUTER_API_KEY:

        try:

            print(
                "Single Vision mode: "
                "trying OpenRouter..."
            )


            openrouter_result = (
                get_openrouter_vision_response(

                    prompt=
                        prompt,

                    image_path=
                        image_path,
                )
            )


            openrouter_result[
                "fallback_used"
            ] = True


            openrouter_result[
                "primary_error"
            ] = gemini_error


            openrouter_result[
                "response_time"
            ] = round(

                time.perf_counter()
                - started_at,

                3,
            )


            return (
                openrouter_result
            )


        except Exception as error:

            raise RuntimeError(

                "All Vision AI providers failed. "
                f"Gemini: {gemini_error} | "
                f"OpenRouter: {error}"
            ) from error


    # ========================================================
    # NOTHING AVAILABLE
    # ========================================================

    raise RuntimeError(

        "Vision AI unavailable. "
        f"Gemini: {gemini_error} | "
        "OpenRouter API key is not configured."
    )