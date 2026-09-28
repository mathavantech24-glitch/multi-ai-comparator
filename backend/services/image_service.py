import base64
import io
from pathlib import Path

from PIL import Image, UnidentifiedImageError


# ============================================================
# CONFIGURATION
# ============================================================

ALLOWED_IMAGE_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
}

ALLOWED_MIME_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
}

MAX_IMAGE_SIZE = (
    10 * 1024 * 1024
)  # 10 MB


class ImageProcessingError(
    Exception
):
    pass


# ============================================================
# VALIDATE IMAGE
# ============================================================

def process_image(
    filename: str,
    content_type: str,
    content: bytes,
):
    if not filename:

        raise ImageProcessingError(
            "Image file name is missing."
        )


    if not content:

        raise ImageProcessingError(
            "The uploaded image is empty."
        )


    if len(content) > MAX_IMAGE_SIZE:

        raise ImageProcessingError(
            "Image is too large. "
            "Maximum size is 10 MB."
        )


    extension = (
        Path(filename)
        .suffix
        .lower()
    )


    if (
        extension
        not in
        ALLOWED_IMAGE_EXTENSIONS
    ):

        raise ImageProcessingError(
            "Unsupported image format. "
            "Supported formats: "
            "PNG, JPG, JPEG and WEBP."
        )


    if (
        content_type
        not in
        ALLOWED_MIME_TYPES
    ):

        raise ImageProcessingError(
            "Invalid image content type."
        )


    # ========================================================
    # VERIFY ACTUAL IMAGE
    # ========================================================

    try:

        image = Image.open(
            io.BytesIO(content)
        )


        image.verify()


        # Reopen after verify()
        image = Image.open(
            io.BytesIO(content)
        )


        width, height = (
            image.size
        )


        detected_format = (
            image.format
            or ""
        ).upper()


    except UnidentifiedImageError:

        raise ImageProcessingError(
            "The uploaded file is not "
            "a valid image."
        )


    except Exception as error:

        raise ImageProcessingError(
            "Unable to process image."
        ) from error


    # ========================================================
    # BASE64
    # ========================================================

    encoded = (
        base64.b64encode(
            content
        )
        .decode("utf-8")
    )


    data_url = (
        f"data:{content_type};"
        f"base64,{encoded}"
    )


    return {

        "filename":
            filename,

        "content_type":
            content_type,

        "extension":
            extension,

        "format":
            detected_format,

        "size":
            len(content),

        "width":
            width,

        "height":
            height,

        "base64":
            encoded,

        "data_url":
            data_url,
    }