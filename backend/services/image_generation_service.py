"""

Image Generation Service

\========================

Text-to-image generation for the Multi AI Comparator.

Provider:

    Hugging Face Inference Providers

Default model:

    black-forest-labs/FLUX.1-schnell

Environment variables:

    HF_TOKEN

    IMAGE_GENERATION_MODEL       optional

    IMAGE_GENERATION_PROVIDER    optional

Example .env:

    HF_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxx

    IMAGE_GENERATION_MODEL=black-forest-labs/FLUX.1-schnell

    IMAGE_GENERATION_PROVIDER=auto

"""

import base64

import io

import os

import time

from typing import Dict, Optional

from dotenv import load_dotenv

# ============================================================

# ENVIRONMENT

# ============================================================

load_dotenv()

HF_TOKEN = (

    os.getenv("HF_TOKEN", "")

    .strip()

)

IMAGE_GENERATION_MODEL = (

    os.getenv(

        "IMAGE_GENERATION_MODEL",

        "black-forest-labs/FLUX.1-schnell",

    )

    .strip()

)

IMAGE_GENERATION_PROVIDER = (

    os.getenv(

        "IMAGE_GENERATION_PROVIDER",

        "auto",

    )

    .strip()

)

# ============================================================

# OPTIONAL HUGGING FACE IMPORT

# ============================================================

try:

    from huggingface_hub import (

        InferenceClient,

    )

    HUGGINGFACE_AVAILABLE = True

except ImportError:

    InferenceClient = None

    HUGGINGFACE_AVAILABLE = False

# ============================================================

# SUPPORTED ASPECT RATIOS

# ============================================================

IMAGE_SIZES = {

    "1:1": (

        1024,

        1024,

    ),

    "16:9": (

        1344,

        768,

    ),

    "9:16": (

        768,

        1344,

    ),

    "4:3": (

        1152,

        864,

    ),

    "3:4": (

        864,

        1152,

    ),

}

# ============================================================

# STYLE PROMPTS

# ============================================================

STYLE_PROMPTS = {

    "auto": "",

    "realistic": (

        "photorealistic, realistic photography, "

        "natural lighting, detailed textures, "

        "high detail"

    ),

    "digital-art": (

        "professional digital artwork, "

        "highly detailed digital painting, "

        "beautiful composition"

    ),

    "illustration": (

        "professional illustration, "

        "clean composition, detailed artwork"

    ),

    "anime": (

        "anime illustration, detailed anime art, "

        "clean linework, expressive lighting"

    ),

    "3d": (

        "high quality 3D render, detailed materials, "

        "professional lighting, cinematic rendering"

    ),

}

# ============================================================

# NEGATIVE PROMPT

# ============================================================

DEFAULT_NEGATIVE_PROMPT = (

    "low quality, blurry, distorted, "

    "deformed, bad anatomy, duplicate, "

    "watermark, logo, unreadable text"

)

# ============================================================

# SERVICE STATUS

# ============================================================

def get_image_generation_status() -> Dict:

    """

    Return image-generation service configuration status.

    """

    configured = bool(

        HUGGINGFACE_AVAILABLE

        and HF_TOKEN

    )

    return {

        "available": configured,

        "sdk_installed": (

            HUGGINGFACE_AVAILABLE

        ),

        "token_configured": bool(

            HF_TOKEN

        ),

        "provider": (

            IMAGE_GENERATION_PROVIDER

        ),

        "model": (

            IMAGE_GENERATION_MODEL

        ),

    }

# ============================================================

# BUILD PROMPT

# ============================================================

def build_image_prompt(

    prompt: str,

    style: Optional[str] = "auto",

) -> str:

    """

    Add optional style instructions to the user's prompt.

    """

    clean_prompt = (

        prompt or ""

    ).strip()

    if not clean_prompt:

        raise ValueError(

            "Image prompt cannot be empty."

        )

    clean_style = (

        style or "auto"

    ).strip().lower()

    style_prompt = (

        STYLE_PROMPTS.get(

            clean_style,

            "",

        )

    )

    if not style_prompt:

        return clean_prompt

    return (

        f"{clean_prompt}. "

        f"Style: {style_prompt}."

    )

# ============================================================

# IMAGE SIZE

# ============================================================

def get_image_size(

    aspect_ratio: Optional[str],

):

    """

    Convert the frontend aspect ratio into width/height.

    """

    ratio = (

        aspect_ratio or "1:1"

    ).strip()

    return IMAGE_SIZES.get(

        ratio,

        IMAGE_SIZES["1:1"],

    )

# ============================================================

# PIL IMAGE -> DATA URL

# ============================================================

def image_to_data_url(

    image,

) -> str:

    """

    Convert the generated PIL image into a PNG data URL.

    Returning a data URL means the frontend can immediately

    display the generated image without requiring a separate

    static-file server.

    """

    buffer = io.BytesIO()

    image.save(

        buffer,

        format="PNG",

    )

    image_bytes = (

        buffer.getvalue()

    )

    encoded = (

        base64.b64encode(

            image_bytes

        )

        .decode("utf-8")

    )

    return (

        "data:image/png;base64,"

        + encoded

    )

# ============================================================

# CREATE CLIENT

# ============================================================

def create_client():

    """

    Create the Hugging Face InferenceClient.

    """

    if not HUGGINGFACE_AVAILABLE:

        raise RuntimeError(

            "huggingface_hub is not installed. "

            "Run: python -m pip install -U huggingface_hub"

        )

    if not HF_TOKEN:

        raise RuntimeError(

            "HF_TOKEN is missing. "

            "Add your Hugging Face token to the .env file."

        )

    return InferenceClient(
        provider=IMAGE_GENERATION_PROVIDER,
        api_key=HF_TOKEN,
    )

# ============================================================

# GENERATE IMAGE

# ============================================================

def generate_image(

    prompt: str,

    style: Optional[str] = "auto",

    aspect_ratio: Optional[str] = "1:1",

) -> Dict:

    """

    Generate an image using Hugging Face Inference Providers.

    Returns:

    {

        "image_url": "data:image/png;base64,...",

        "provider": "Hugging Face",

        "model": "...",

        "generation_time": 4.21

    }

    """

    clean_prompt = (

        prompt or ""

    ).strip()

    if not clean_prompt:

        raise ValueError(

            "Image prompt cannot be empty."

        )

    final_prompt = (

        build_image_prompt(

            clean_prompt,

            style,

        )

    )

    width, height = (

        get_image_size(

            aspect_ratio

        )

    )

    client = (

        create_client()

    )

    started_at = (

        time.perf_counter()

    )

    try:

        image = (

            client.text_to_image(

                final_prompt,

                model=(

                    IMAGE_GENERATION_MODEL

                ),

                width=width,

                height=height,

                negative_prompt=(

                    DEFAULT_NEGATIVE_PROMPT

                ),

            )

        )

    except Exception as error:

        message = str(

            error

        )

        lowered = (

            message.lower()

        )

        # --------------------------------------------

        # AUTHENTICATION

        # --------------------------------------------

        if (

            "401" in message

            or "unauthorized" in lowered

            or "invalid token" in lowered

        ):

            raise RuntimeError(

                "Hugging Face authentication failed. "

                "Check HF_TOKEN in your .env file."

            ) from error

        # --------------------------------------------

        # PERMISSION

        # --------------------------------------------

        if (

            "403" in message

            or "forbidden" in lowered

        ):

            raise RuntimeError(

                "Hugging Face denied access to the image model. "

                "Check your token permissions, provider access, "

                "and model availability."

            ) from error

        # --------------------------------------------

        # RATE LIMIT / CREDIT

        # --------------------------------------------

        if (

            "429" in message

            or "rate limit" in lowered

            or "quota" in lowered

            or "credit" in lowered

        ):

            raise RuntimeError(

                "Image generation quota or rate limit was reached. "

                "Check your Hugging Face Inference Providers usage."

            ) from error

        # --------------------------------------------

        # MODEL / PROVIDER

        # --------------------------------------------

        if (

            "404" in message

            or "not found" in lowered

        ):

            raise RuntimeError(

                "The configured image model or provider "

                "is not currently available."

            ) from error

        # --------------------------------------------

        # GENERIC ERROR

        # --------------------------------------------

        raise RuntimeError(

            "Image generation failed: "

            + message

        ) from error

    generation_time = round(

        time.perf_counter()

        - started_at,

        3,

    )

    if image is None:

        raise RuntimeError(

            "Image generation completed but "

            "no image was returned."

        )

    # Hugging Face text_to_image normally returns

    # a PIL.Image object.

    try:

        image_url = (

            image_to_data_url(

                image

            )

        )

    except Exception as error:

        raise RuntimeError(

            "The generated image could not "

            "be converted to PNG."

        ) from error

    return {

        "image_url": (

            image_url

        ),

        "provider": (

            "Hugging Face "

            "Inference Providers"

        ),

        "model": (

            IMAGE_GENERATION_MODEL

        ),

        "generation_time": (

            generation_time

        ),

        "style": (

            style or "auto"

        ),

        "aspect_ratio": (

            aspect_ratio or "1:1"

        ),

        "width": width,

        "height": height,

    }

# ============================================================
# HYBRID FALLBACK EXTENSION
# Primary: Hugging Face (original implementation above)
# Secondary: Pollinations (requires its own API key and budget)
# ============================================================

import logging
from urllib.parse import quote

_logger = logging.getLogger(__name__)
_original_generate_image = generate_image
_original_get_image_generation_status = get_image_generation_status


def _pollinations_key():
    return os.getenv("POLLINATIONS_API_KEY", "").strip()


def _fallback_enabled():
    return os.getenv("IMAGE_FALLBACK_ENABLED", "true").lower() in ("true", "1", "yes")


def _generate_pollinations(prompt, style, aspect_ratio):
    import requests
    from PIL import Image

    key = _pollinations_key()
    if not key:
        raise RuntimeError("Pollinations fallback is not configured: POLLINATIONS_API_KEY missing")

    model = os.getenv("POLLINATIONS_IMAGE_MODEL", "flux").strip() or "flux"
    width, height = get_image_size(aspect_ratio)
    final_prompt = build_image_prompt(prompt, style)
    # Encode the prompt as a single URL path component; do not expose the key in the URL.
    url = "https://gen.pollinations.ai/image/" + quote(final_prompt, safe="")
    response = requests.get(
        url,
        params={"model": model, "width": width, "height": height},
        headers={"Authorization": f"Bearer {key}", "Accept": "image/*"},
        timeout=(10, 120),
    )
    if response.status_code != 200:
        raise RuntimeError(f"Pollinations returned HTTP {response.status_code}")
    if not response.headers.get("content-type", "").lower().startswith("image/"):
        raise RuntimeError("Pollinations did not return image content")
    if len(response.content) > 20 * 1024 * 1024:
        raise RuntimeError("Pollinations image exceeded 20 MB limit")
    try:
        with Image.open(io.BytesIO(response.content)) as loaded:
            loaded.load()
            image = loaded.convert("RGB")
    except Exception as error:
        raise RuntimeError("Pollinations returned invalid image data") from error
    return image, model


def get_image_generation_status() -> Dict:
    """Preserve original status keys; add fallback metadata."""
    status = _original_get_image_generation_status()
    fallback_ready = _fallback_enabled() and bool(_pollinations_key())
    status["available"] = bool(status["available"] or fallback_ready)
    status["fallback_enabled"] = _fallback_enabled()
    status["fallback_configured"] = fallback_ready
    status["fallback_provider"] = "Pollinations"
    status["fallback_model"] = os.getenv("POLLINATIONS_IMAGE_MODEL", "flux")
    return status


def generate_image(
    prompt: str,
    style: Optional[str] = "auto",
    aspect_ratio: Optional[str] = "1:1",
) -> Dict:
    """Generate via Hugging Face, automatically falling back to Pollinations.

    The original return fields are preserved on both paths. Provider calls may
    consume credits; the fallback is not guaranteed to be free or available.
    """
    clean_prompt = (prompt or "").strip()
    if not clean_prompt:
        raise ValueError("Image prompt cannot be empty.")
    started = time.perf_counter()
    primary_error = None
    try:
        return _original_generate_image(clean_prompt, style, aspect_ratio)
    except Exception as error:
        primary_error = error
        _logger.warning("Primary image provider failed: %s", type(error).__name__)

    if not _fallback_enabled() or not _pollinations_key():
        raise RuntimeError(
            "Primary image generation failed and fallback is disabled or not configured: "
            + str(primary_error)
        ) from primary_error

    try:
        image, model = _generate_pollinations(clean_prompt, style, aspect_ratio)
        width, height = image.size
        return {
            "image_url": image_to_data_url(image),
            "provider": "Pollinations",
            "model": model,
            "generation_time": round(time.perf_counter() - started, 3),
            "style": style or "auto",
            "aspect_ratio": aspect_ratio or "1:1",
            "width": width,
            "height": height,
        }
    except Exception as fallback_error:
        _logger.warning("Fallback image provider failed: %s", type(fallback_error).__name__)
        raise RuntimeError(
            "Image generation unavailable from both providers. "
            f"Primary: {primary_error}. "
            f"Fallback: {fallback_error}."
        ) from fallback_error
