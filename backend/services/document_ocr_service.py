# ============================================================
# DOCUMENT OCR SERVICE
# Multi AI Response Comparator
#
# Purpose:
#   Extract readable text from scanned/image-only PDF files.
#
# Flow:
#   PDF
#    ↓
#   Render PDF pages as images
#    ↓
#   Send each page to Vision AI
#    ↓
#   Extract text
#    ↓
#   Combine page text
#    ↓
#   Return to document_service.py
#
# Uses:
#   - PyMuPDF for PDF → image conversion
#   - Existing vision_service.py for AI OCR
# ============================================================


import os
import tempfile
import time

from pathlib import Path

import fitz  # PyMuPDF


# ============================================================
# EXISTING VISION SERVICE
# ============================================================

try:

    from services.vision_service import (
        get_vision_response,
    )

    VISION_OCR_AVAILABLE = True

except Exception as error:

    print(
        "OCR Vision service import error:",
        error,
    )

    get_vision_response = None

    VISION_OCR_AVAILABLE = False


# ============================================================
# CONFIGURATION
# ============================================================

MAX_OCR_PAGES = int(
    os.getenv(
        "MAX_OCR_PAGES",
        "10",
    )
)


OCR_RENDER_DPI = int(
    os.getenv(
        "OCR_RENDER_DPI",
        "160",
    )
)


MIN_OCR_TEXT_LENGTH = int(
    os.getenv(
        "MIN_OCR_TEXT_LENGTH",
        "10",
    )
)


# ============================================================
# OCR PROMPT
# ============================================================

OCR_PROMPT = """
Extract all readable text from this document page.

Requirements:

1. Perform OCR on the page.
2. Return only the text visible in the document.
3. Preserve headings where possible.
4. Preserve paragraph order.
5. Preserve numbers, dates, names and technical terms.
6. Preserve table information in readable text form.
7. Do not summarize the document.
8. Do not explain the image.
9. Do not add information that is not visible.
10. If a word cannot be read confidently, use [unclear].
11. If there is no readable text, return exactly:
NO_READABLE_TEXT
""".strip()


# ============================================================
# NORMALIZE OCR TEXT
# ============================================================

def normalize_ocr_text(
    text: str,
) -> str:

    if not isinstance(
        text,
        str,
    ):

        return ""

    text = (
        text.strip()
    )

    if not text:

        return ""

    if (
        text.upper()
        == "NO_READABLE_TEXT"
    ):

        return ""

    lines = []

    for line in (
        text.splitlines()
    ):

        cleaned_line = (
            " ".join(
                line.split()
            )
        )

        if cleaned_line:

            lines.append(
                cleaned_line
            )

    return (
        "\n".join(
            lines
        )
        .strip()
    )


# ============================================================
# VALIDATE PDF
# ============================================================

def validate_pdf(
    pdf_path: str,
) -> Path:

    if not pdf_path:

        raise ValueError(
            "PDF path is missing."
        )

    path = Path(
        pdf_path
    )

    if not path.exists():

        raise FileNotFoundError(
            f"PDF not found: {pdf_path}"
        )

    if not path.is_file():

        raise ValueError(
            "PDF path is not a valid file."
        )

    if (
        path.suffix.lower()
        != ".pdf"
    ):

        raise ValueError(
            "OCR PDF processing requires "
            "a PDF file."
        )

    if (
        path.stat().st_size
        <= 0
    ):

        raise ValueError(
            "PDF file is empty."
        )

    return path


# ============================================================
# PDF PAGE → IMAGE
# ============================================================

def render_pdf_page(
    page,
    output_path: Path,
):

    # --------------------------------------------------------
    # Convert DPI to PyMuPDF zoom
    #
    # Default PDF resolution = 72 DPI
    # --------------------------------------------------------

    zoom = (
        OCR_RENDER_DPI
        / 72
    )

    matrix = fitz.Matrix(
        zoom,
        zoom,
    )

    try:

        pixmap = (
            page.get_pixmap(

                matrix=
                    matrix,

                alpha=
                    False,
            )
        )

        pixmap.save(
            str(
                output_path
            )
        )

    except Exception as error:

        raise RuntimeError(
            "Unable to convert PDF page "
            f"to image: {error}"
        ) from error


# ============================================================
# EXTRACT TEXT FROM IMAGE
# ============================================================

def extract_text_from_image(
    image_path: str,
) -> dict:

    if (
        not VISION_OCR_AVAILABLE

        or

        get_vision_response
        is None
    ):

        raise RuntimeError(
            "Vision OCR service "
            "is unavailable."
        )

    started_at = (
        time.perf_counter()
    )

    try:

        result = (
            get_vision_response(

                prompt=
                    OCR_PROMPT,

                image_path=
                    image_path,
            )
        )

    except Exception as error:

        raise RuntimeError(
            "Vision OCR request failed: "
            f"{error}"
        ) from error

    if not isinstance(
        result,
        dict,
    ):

        raise RuntimeError(
            "Vision OCR returned "
            "an invalid result."
        )

    status = (
        result.get(
            "status"
        )
    )

    # Some versions of vision_service.py
    # return response without status.
    response = (
        result.get(
            "response",
            "",
        )
    )

    if (
        status

        and

        status != "success"
    ):

        raise RuntimeError(
            result.get(
                "error"
            )
            or
            "Vision OCR failed."
        )

    text = (
        normalize_ocr_text(
            response
        )
    )

    elapsed = round(

        time.perf_counter()
        - started_at,

        3,
    )

    return {

        "text":
            text,

        "provider":
            result.get(
                "provider"
            ),

        "actual_model":
            result.get(
                "actual_model"
            ),

        "fallback_used":
            result.get(
                "fallback_used",
                False,
            ),

        "response_time":
            elapsed,
    }


# ============================================================
# OCR SINGLE PDF PAGE
# ============================================================

def ocr_pdf_page(
    page,
    page_number: int,
    temp_directory: str,
) -> dict:

    image_path = (

        Path(
            temp_directory
        )

        /

        f"page_{page_number}.png"
    )

    # ========================================================
    # RENDER
    # ========================================================

    render_pdf_page(

        page=
            page,

        output_path=
            image_path,
    )

    # ========================================================
    # OCR
    # ========================================================

    result = (
        extract_text_from_image(
            str(
                image_path
            )
        )
    )

    text = (
        result.get(
            "text",
            "",
        )
    )

    readable = (

        len(
            text
        )

        >=

        MIN_OCR_TEXT_LENGTH
    )

    return {

        "page_number":
            page_number,

        "readable":
            readable,

        "text":
            text,

        "provider":
            result.get(
                "provider"
            ),

        "actual_model":
            result.get(
                "actual_model"
            ),

        "fallback_used":
            result.get(
                "fallback_used",
                False,
            ),

        "response_time":
            result.get(
                "response_time",
                0,
            ),
    }


# ============================================================
# OCR PDF
# ============================================================

def extract_scanned_pdf_text(
    pdf_path: str,
) -> dict:
    """
    Extract text from a scanned/image-only PDF.

    Returns:

    {
        "text": "...",
        "page_count": 5,
        "processed_pages": 5,
        "successful_pages": 5,
        "failed_pages": 0,
        "truncated_pages": False,
        "ocr_used": True,
        "pages": [...]
    }
    """

    path = (
        validate_pdf(
            pdf_path
        )
    )

    if (
        not VISION_OCR_AVAILABLE
    ):

        raise RuntimeError(
            "OCR cannot run because "
            "Vision AI is unavailable."
        )

    started_at = (
        time.perf_counter()
    )

    # ========================================================
    # OPEN PDF
    # ========================================================

    try:

        pdf_document = (
            fitz.open(
                str(
                    path
                )
            )
        )

    except Exception as error:

        raise RuntimeError(
            f"Unable to open PDF for OCR: "
            f"{error}"
        ) from error

    try:

        total_pages = (
            len(
                pdf_document
            )
        )

        if total_pages <= 0:

            raise ValueError(
                "PDF contains no pages."
            )

        # ====================================================
        # PAGE LIMIT
        # ====================================================

        pages_to_process = min(

            total_pages,

            MAX_OCR_PAGES,
        )

        truncated_pages = (

            total_pages
            >
            MAX_OCR_PAGES
        )

        page_results = []

        extracted_pages = []

        successful_pages = 0

        failed_pages = 0

        # ====================================================
        # TEMPORARY PAGE IMAGES
        # ====================================================

        with tempfile.TemporaryDirectory(
            prefix="multi_ai_ocr_"
        ) as temp_directory:

            for page_index in range(
                pages_to_process
            ):

                page_number = (
                    page_index
                    + 1
                )

                print(
                    "OCR processing PDF page "
                    f"{page_number}/"
                    f"{pages_to_process}..."
                )

                try:

                    page = (
                        pdf_document[
                            page_index
                        ]
                    )

                    result = (
                        ocr_pdf_page(

                            page=
                                page,

                            page_number=
                                page_number,

                            temp_directory=
                                temp_directory,
                        )
                    )

                    page_results.append(
                        result
                    )

                    if (
                        result[
                            "readable"
                        ]
                    ):

                        successful_pages += 1

                        extracted_pages.append(

                            (
                                f"--- OCR Page "
                                f"{page_number} ---\n"
                                f"{result['text']}"
                            )
                        )

                        print(
                            "OCR page "
                            f"{page_number}: success."
                        )

                    else:

                        print(
                            "OCR page "
                            f"{page_number}: "
                            "no readable text."
                        )

                except Exception as error:

                    failed_pages += 1

                    error_message = str(
                        error
                    )

                    print(
                        "OCR page "
                        f"{page_number} failed:",
                        error_message,
                    )

                    page_results.append(
                        {
                            "page_number":
                                page_number,

                            "readable":
                                False,

                            "text":
                                "",

                            "error":
                                error_message,

                            "provider":
                                None,

                            "actual_model":
                                None,

                            "fallback_used":
                                False,

                            "response_time":
                                0,
                        }
                    )

        # ====================================================
        # COMBINE TEXT
        # ====================================================

        combined_text = (
            "\n\n".join(
                extracted_pages
            )
            .strip()
        )

        # ====================================================
        # NOTHING EXTRACTED
        # ====================================================

        if not combined_text:

            raise ValueError(
                "OCR could not find readable "
                "text in the scanned PDF."
            )

        elapsed = round(

            time.perf_counter()
            - started_at,

            3,
        )

        return {

            "text":
                combined_text,

            "page_count":
                total_pages,

            "processed_pages":
                pages_to_process,

            "successful_pages":
                successful_pages,

            "failed_pages":
                failed_pages,

            "truncated_pages":
                truncated_pages,

            "ocr_used":
                True,

            "ocr_time":
                elapsed,

            "pages":
                page_results,
        }

    finally:

        pdf_document.close()


# ============================================================
# SAFE OCR WRAPPER
# ============================================================

def try_scanned_pdf_ocr(
    pdf_path: str,
) -> dict:
    """
    Safe wrapper for document_service.py.

    Instead of crashing the whole application,
    returns a structured success/error result.
    """

    try:

        result = (
            extract_scanned_pdf_text(
                pdf_path
            )
        )

        return {

            "success":
                True,

            **result,
        }

    except Exception as error:

        return {

            "success":
                False,

            "text":
                "",

            "ocr_used":
                True,

            "error":
                str(
                    error
                ),
        }


# ============================================================
# SERVICE STATUS
# ============================================================

def get_ocr_service_status() -> dict:

    return {

        "available":
            VISION_OCR_AVAILABLE,

        "max_pages":
            MAX_OCR_PAGES,

        "render_dpi":
            OCR_RENDER_DPI,

        "minimum_text_length":
            MIN_OCR_TEXT_LENGTH,
    }