# ============================================================
# DOCUMENT SERVICE
# Multi AI Response Comparator
#
# Supported:
#   - PDF
#   - DOCX
#   - TXT
#   - CSV
#   - JSON
#
# PDF flow:
#   PDF
#    ↓
#   PyPDF normal text extraction
#    ↓
#   Enough readable text?
#      ├── YES → Normal document analysis
#      └── NO  → Vision OCR fallback
#                  ↓
#             PDF pages → images
#                  ↓
#              Vision AI OCR
#                  ↓
#             Extracted text
#
# Responsibilities:
#   - Validate document
#   - Extract document text
#   - Automatic scanned-PDF OCR
#   - Normalize text
#   - Limit AI context
#   - Generate document AI prompt
# ============================================================


import csv
import json
import os

from pathlib import Path
from typing import Optional

from docx import Document
from pypdf import PdfReader


# ============================================================
# OCR SERVICE
# ============================================================

try:

    from services.document_ocr_service import (
        try_scanned_pdf_ocr,
        get_ocr_service_status,
    )

    OCR_SERVICE_AVAILABLE = True

except Exception as error:

    print(
        "Document OCR service import error:",
        error,
    )

    try_scanned_pdf_ocr = None
    get_ocr_service_status = None

    OCR_SERVICE_AVAILABLE = False


# ============================================================
# CONFIGURATION
# ============================================================

SUPPORTED_DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".txt",
    ".csv",
    ".json",
}


MAX_DOCUMENT_SIZE = int(
    os.getenv(
        "MAX_DOCUMENT_SIZE",
        str(
            10 * 1024 * 1024
        ),
    )
)


MAX_EXTRACTED_CHARACTERS = int(
    os.getenv(
        "MAX_EXTRACTED_CHARACTERS",
        "30000",
    )
)


# Minimum amount of embedded PDF text required before
# we consider normal PDF extraction successful.
#
# A PDF with less than this amount of useful text can
# be a scanned/image-only PDF.
MIN_PDF_TEXT_LENGTH = int(
    os.getenv(
        "MIN_PDF_TEXT_LENGTH",
        "30",
    )
)


# Enable / disable OCR fallback without modifying code.
ENABLE_PDF_OCR = (
    os.getenv(
        "ENABLE_PDF_OCR",
        "true",
    )
    .strip()
    .lower()
    in {
        "1",
        "true",
        "yes",
        "on",
    }
)


# ============================================================
# VALIDATE DOCUMENT
# ============================================================

def validate_document(
    file_path: str,
) -> tuple[Path, str]:

    if not file_path:

        raise ValueError(
            "Document path is missing."
        )

    path = Path(
        file_path
    )

    if not path.exists():

        raise FileNotFoundError(
            f"Document not found: {file_path}"
        )

    if not path.is_file():

        raise ValueError(
            "Document path is not a valid file."
        )

    extension = (
        path.suffix.lower()
    )

    if (
        extension
        not in SUPPORTED_DOCUMENT_EXTENSIONS
    ):

        raise ValueError(
            "Unsupported document type. "
            "Supported formats: "
            "PDF, DOCX, TXT, CSV and JSON."
        )

    file_size = (
        path.stat().st_size
    )

    if file_size <= 0:

        raise ValueError(
            "The uploaded document is empty."
        )

    if file_size > MAX_DOCUMENT_SIZE:

        raise ValueError(
            "Document is too large. "
            f"Maximum size is "
            f"{MAX_DOCUMENT_SIZE / (1024 * 1024):.0f} MB."
        )

    return (
        path,
        extension,
    )


# ============================================================
# NORMALIZE TEXT
# ============================================================

def normalize_text(
    text: str,
) -> str:

    if not isinstance(
        text,
        str,
    ):

        return ""

    cleaned_lines = []

    for line in (
        text.splitlines()
    ):

        cleaned_line = (
            " ".join(
                line.split()
            )
        )

        if cleaned_line:

            cleaned_lines.append(
                cleaned_line
            )

    return (
        "\n".join(
            cleaned_lines
        )
        .strip()
    )


# ============================================================
# LIMIT DOCUMENT TEXT
# ============================================================

def limit_document_text(
    text: str,
) -> tuple[str, bool]:

    if (
        len(text)
        <= MAX_EXTRACTED_CHARACTERS
    ):

        return (
            text,
            False,
        )

    limited_text = (
        text[
            :MAX_EXTRACTED_CHARACTERS
        ]
        .rstrip()
    )

    limited_text += (
        "\n\n"
        "[Document content truncated because "
        "the extracted text exceeds the "
        "current analysis limit.]"
    )

    return (
        limited_text,
        True,
    )


# ============================================================
# CHECK PDF TEXT QUALITY
# ============================================================

def has_useful_pdf_text(
    text: str,
) -> bool:
    """
    Decide whether PyPDF extracted enough useful text.

    If False, the PDF is treated as potentially scanned
    and OCR fallback is attempted.
    """

    if not text:

        return False

    clean_text = (
        normalize_text(
            text
        )
    )

    if not clean_text:

        return False

    # --------------------------------------------------------
    # Count useful alphanumeric characters
    # --------------------------------------------------------

    useful_characters = sum(

        1

        for character
        in clean_text

        if character.isalnum()
    )

    if (
        useful_characters
        < MIN_PDF_TEXT_LENGTH
    ):

        return False

    return True


# ============================================================
# TXT EXTRACTION
# ============================================================

def extract_txt(
    path: Path,
) -> str:

    try:

        return (
            path.read_text(
                encoding="utf-8",
                errors="replace",
            )
        )

    except Exception as error:

        raise RuntimeError(
            f"Unable to read TXT file: {error}"
        ) from error


# ============================================================
# NORMAL PDF EXTRACTION
# ============================================================

def extract_pdf_native(
    path: Path,
) -> tuple[str, int]:
    """
    Extract embedded text from PDF using PyPDF.

    This function does NOT perform OCR.
    """

    try:

        reader = (
            PdfReader(
                str(
                    path
                )
            )
        )

    except Exception as error:

        raise RuntimeError(
            f"Unable to open PDF: {error}"
        ) from error

    page_count = (
        len(
            reader.pages
        )
    )

    if page_count <= 0:

        raise ValueError(
            "PDF contains no pages."
        )

    extracted_pages = []

    for page_number, page in enumerate(
        reader.pages,
        start=1,
    ):

        try:

            page_text = (
                page.extract_text()
                or ""
            )

        except Exception as error:

            print(
                f"PDF page {page_number} "
                f"text extraction failed:",
                error,
            )

            page_text = ""

        page_text = (
            normalize_text(
                page_text
            )
        )

        if page_text:

            extracted_pages.append(

                (
                    f"--- Page "
                    f"{page_number} ---\n"
                    f"{page_text}"
                )
            )

    combined_text = (
        "\n\n".join(
            extracted_pages
        )
        .strip()
    )

    return (
        combined_text,
        page_count,
    )


# ============================================================
# PDF EXTRACTION WITH AUTOMATIC OCR
# ============================================================

def extract_pdf(
    path: Path,
) -> dict:
    """
    PDF processing pipeline.

    1. Try normal embedded-text extraction.
    2. Check whether useful text exists.
    3. If not, automatically use Vision OCR.
    """

    print(
        "PDF: trying normal text extraction..."
    )

    native_text = ""

    native_page_count = 0

    native_error = None

    # ========================================================
    # NORMAL EXTRACTION
    # ========================================================

    try:

        (
            native_text,
            native_page_count,
        ) = (
            extract_pdf_native(
                path
            )
        )

    except Exception as error:

        native_error = str(
            error
        )

        print(
            "Normal PDF extraction failed:",
            native_error,
        )

    # ========================================================
    # NORMAL PDF SUCCESS
    # ========================================================

    if has_useful_pdf_text(
        native_text
    ):

        print(
            "PDF: readable embedded text found."
        )

        return {

            "text":
                native_text,

            "page_count":
                native_page_count,

            "extraction_method":
                "native",

            "ocr_used":
                False,

            "ocr_provider":
                None,

            "ocr_model":
                None,

            "ocr_fallback_used":
                False,

            "ocr_processed_pages":
                0,

            "ocr_successful_pages":
                0,

            "ocr_failed_pages":
                0,

            "ocr_truncated_pages":
                False,

            "ocr_time":
                0,

            "native_extraction_error":
                native_error,
        }

    # ========================================================
    # POSSIBLE SCANNED PDF
    # ========================================================

    print(
        "PDF: no useful embedded text found."
    )

    # ========================================================
    # OCR DISABLED
    # ========================================================

    if not ENABLE_PDF_OCR:

        raise ValueError(
            "No readable embedded text was found "
            "in this PDF. The document may be "
            "scanned or image-only, and PDF OCR "
            "is currently disabled."
        )

    # ========================================================
    # OCR SERVICE NOT AVAILABLE
    # ========================================================

    if (
        not OCR_SERVICE_AVAILABLE

        or

        try_scanned_pdf_ocr
        is None
    ):

        raise ValueError(
            "No readable embedded text was found "
            "in this PDF. It appears to be scanned "
            "or image-only, but the OCR service "
            "is unavailable."
        )

    # ========================================================
    # OCR FALLBACK
    # ========================================================

    print(
        "PDF: starting Vision OCR fallback..."
    )

    ocr_result = (
        try_scanned_pdf_ocr(
            str(
                path
            )
        )
    )

    # ========================================================
    # OCR FAILED
    # ========================================================

    if not ocr_result.get(
        "success",
        False,
    ):

        ocr_error = (
            ocr_result.get(
                "error"
            )

            or

            "Unknown OCR error."
        )

        raise ValueError(
            "No readable embedded text was found "
            "in this PDF and OCR extraction also "
            f"failed: {ocr_error}"
        )

    # ========================================================
    # OCR TEXT
    # ========================================================

    ocr_text = (
        normalize_text(

            ocr_result.get(
                "text",
                "",
            )
        )
    )

    if not ocr_text:

        raise ValueError(
            "OCR completed but no readable "
            "text could be extracted from "
            "the PDF."
        )

    print(
        "PDF: Vision OCR extraction successful."
    )

    # ========================================================
    # DETERMINE PROVIDER / MODEL
    # ========================================================

    ocr_provider = None

    ocr_model = None

    ocr_fallback_used = False

    pages = (
        ocr_result.get(
            "pages",
            [],
        )
    )

    for page in pages:

        if not isinstance(
            page,
            dict,
        ):

            continue

        if (
            not ocr_provider

            and

            page.get(
                "provider"
            )
        ):

            ocr_provider = (
                page.get(
                    "provider"
                )
            )

        if (
            not ocr_model

            and

            page.get(
                "actual_model"
            )
        ):

            ocr_model = (
                page.get(
                    "actual_model"
                )
            )

        if page.get(
            "fallback_used",
            False,
        ):

            ocr_fallback_used = True

    return {

        "text":
            ocr_text,

        "page_count":
            ocr_result.get(
                "page_count",
                native_page_count,
            ),

        "extraction_method":
            "vision_ocr",

        "ocr_used":
            True,

        "ocr_provider":
            ocr_provider,

        "ocr_model":
            ocr_model,

        "ocr_fallback_used":
            ocr_fallback_used,

        "ocr_processed_pages":
            ocr_result.get(
                "processed_pages",
                0,
            ),

        "ocr_successful_pages":
            ocr_result.get(
                "successful_pages",
                0,
            ),

        "ocr_failed_pages":
            ocr_result.get(
                "failed_pages",
                0,
            ),

        "ocr_truncated_pages":
            ocr_result.get(
                "truncated_pages",
                False,
            ),

        "ocr_time":
            ocr_result.get(
                "ocr_time",
                0,
            ),

        "native_extraction_error":
            native_error,
    }


# ============================================================
# DOCX EXTRACTION
# ============================================================

def extract_docx(
    path: Path,
) -> str:

    try:

        document = (
            Document(
                str(
                    path
                )
            )
        )

    except Exception as error:

        raise RuntimeError(
            f"Unable to open DOCX file: {error}"
        ) from error

    parts = []

    # ========================================================
    # PARAGRAPHS
    # ========================================================

    for paragraph in (
        document.paragraphs
    ):

        text = (
            normalize_text(
                paragraph.text
            )
        )

        if text:

            parts.append(
                text
            )

    # ========================================================
    # TABLES
    # ========================================================

    for table_number, table in enumerate(
        document.tables,
        start=1,
    ):

        rows = []

        for row in (
            table.rows
        ):

            values = []

            for cell in (
                row.cells
            ):

                value = (
                    normalize_text(
                        cell.text
                    )
                )

                values.append(
                    value
                )

            if any(
                values
            ):

                rows.append(
                    " | ".join(
                        values
                    )
                )

        if rows:

            parts.append(
                (
                    f"--- Table "
                    f"{table_number} ---"
                )
            )

            parts.extend(
                rows
            )

    return (
        "\n".join(
            parts
        )
    )


# ============================================================
# CSV EXTRACTION
# ============================================================

def extract_csv(
    path: Path,
) -> str:

    rows = []

    try:

        with open(
            path,
            "r",
            encoding="utf-8-sig",
            errors="replace",
            newline="",
        ) as file:

            reader = (
                csv.reader(
                    file
                )
            )

            for row in (
                reader
            ):

                cleaned_values = [

                    " ".join(
                        str(
                            value
                        )
                        .split()
                    )

                    for value
                    in row
                ]

                if any(
                    cleaned_values
                ):

                    rows.append(
                        " | ".join(
                            cleaned_values
                        )
                    )

    except Exception as error:

        raise RuntimeError(
            f"Unable to read CSV file: {error}"
        ) from error

    return (
        "\n".join(
            rows
        )
    )


# ============================================================
# JSON EXTRACTION
# ============================================================

def extract_json(
    path: Path,
) -> str:

    try:

        with open(
            path,
            "r",
            encoding="utf-8",
            errors="replace",
        ) as file:

            data = (
                json.load(
                    file
                )
            )

    except json.JSONDecodeError as error:

        raise RuntimeError(
            f"Invalid JSON document: {error}"
        ) from error

    except Exception as error:

        raise RuntimeError(
            f"Unable to read JSON file: {error}"
        ) from error

    return (
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False,
        )
    )


# ============================================================
# MAIN DOCUMENT EXTRACTION
# ============================================================

def extract_document(
    file_path: str,
) -> dict:

    path, extension = (
        validate_document(
            file_path
        )
    )

    # ========================================================
    # DEFAULT METADATA
    # ========================================================

    page_count = None

    extraction_method = "native"

    ocr_used = False

    ocr_provider = None

    ocr_model = None

    ocr_fallback_used = False

    ocr_processed_pages = 0

    ocr_successful_pages = 0

    ocr_failed_pages = 0

    ocr_truncated_pages = False

    ocr_time = 0

    native_extraction_error = None

    # ========================================================
    # PDF
    # ========================================================

    if extension == ".pdf":

        pdf_result = (
            extract_pdf(
                path
            )
        )

        raw_text = (
            pdf_result[
                "text"
            ]
        )

        page_count = (
            pdf_result.get(
                "page_count"
            )
        )

        extraction_method = (
            pdf_result.get(
                "extraction_method",
                "native",
            )
        )

        ocr_used = (
            pdf_result.get(
                "ocr_used",
                False,
            )
        )

        ocr_provider = (
            pdf_result.get(
                "ocr_provider"
            )
        )

        ocr_model = (
            pdf_result.get(
                "ocr_model"
            )
        )

        ocr_fallback_used = (
            pdf_result.get(
                "ocr_fallback_used",
                False,
            )
        )

        ocr_processed_pages = (
            pdf_result.get(
                "ocr_processed_pages",
                0,
            )
        )

        ocr_successful_pages = (
            pdf_result.get(
                "ocr_successful_pages",
                0,
            )
        )

        ocr_failed_pages = (
            pdf_result.get(
                "ocr_failed_pages",
                0,
            )
        )

        ocr_truncated_pages = (
            pdf_result.get(
                "ocr_truncated_pages",
                False,
            )
        )

        ocr_time = (
            pdf_result.get(
                "ocr_time",
                0,
            )
        )

        native_extraction_error = (
            pdf_result.get(
                "native_extraction_error"
            )
        )

    # ========================================================
    # DOCX
    # ========================================================

    elif extension == ".docx":

        raw_text = (
            extract_docx(
                path
            )
        )

    # ========================================================
    # TXT
    # ========================================================

    elif extension == ".txt":

        raw_text = (
            extract_txt(
                path
            )
        )

    # ========================================================
    # CSV
    # ========================================================

    elif extension == ".csv":

        raw_text = (
            extract_csv(
                path
            )
        )

    # ========================================================
    # JSON
    # ========================================================

    elif extension == ".json":

        raw_text = (
            extract_json(
                path
            )
        )

    else:

        raise ValueError(
            "Unsupported document type."
        )

    # ========================================================
    # NORMALIZE
    # ========================================================

    extracted_text = (
        normalize_text(
            raw_text
        )
    )

    # ========================================================
    # EMPTY DOCUMENT
    # ========================================================

    if not extracted_text:

        raise ValueError(
            "No readable text was found "
            "in this document."
        )

    # ========================================================
    # ORIGINAL STATISTICS
    # ========================================================

    character_count = (
        len(
            extracted_text
        )
    )

    word_count = (
        len(
            extracted_text.split()
        )
    )

    # ========================================================
    # LIMIT AI CONTEXT
    # ========================================================

    limited_text, truncated = (
        limit_document_text(
            extracted_text
        )
    )

    # ========================================================
    # RESULT
    # ========================================================

    return {

        "filename":
            path.name,

        "extension":
            extension,

        "file_size":
            path.stat().st_size,

        "page_count":
            page_count,

        "character_count":
            character_count,

        "word_count":
            word_count,

        "truncated":
            truncated,

        "text":
            limited_text,

        # ----------------------------------------------------
        # EXTRACTION INFORMATION
        # ----------------------------------------------------

        "extraction_method":
            extraction_method,

        # ----------------------------------------------------
        # OCR INFORMATION
        # ----------------------------------------------------

        "ocr_used":
            ocr_used,

        "ocr_provider":
            ocr_provider,

        "ocr_model":
            ocr_model,

        "ocr_fallback_used":
            ocr_fallback_used,

        "ocr_processed_pages":
            ocr_processed_pages,

        "ocr_successful_pages":
            ocr_successful_pages,

        "ocr_failed_pages":
            ocr_failed_pages,

        "ocr_truncated_pages":
            ocr_truncated_pages,

        "ocr_time":
            ocr_time,

        "native_extraction_error":
            native_extraction_error,
    }


# ============================================================
# BUILD DOCUMENT AI PROMPT
# ============================================================

def build_document_prompt(
    user_prompt: str,
    filename: str,
    document_text: str,
    extraction_method: str = "native",
) -> str:

    if isinstance(
        user_prompt,
        str,
    ):

        clean_prompt = (
            user_prompt.strip()
        )

    else:

        clean_prompt = ""

    if not clean_prompt:

        clean_prompt = (
            "Summarize this document and "
            "explain the important points."
        )

    clean_filename = (

        filename.strip()

        if (
            isinstance(
                filename,
                str,
            )

            and

            filename.strip()
        )

        else

        "Uploaded Document"
    )

    # ========================================================
    # OCR NOTE
    # ========================================================

    if (
        extraction_method
        == "vision_ocr"
    ):

        extraction_note = (
            "The document text below was extracted "
            "from a scanned PDF using OCR. "
            "Minor OCR recognition errors may exist."
        )

    else:

        extraction_note = (
            "The document text below was extracted "
            "directly from the uploaded document."
        )

    return f"""
You are analyzing a document uploaded by the user.

FILE NAME:
{clean_filename}

EXTRACTION INFORMATION:
{extraction_note}

USER REQUEST:
{clean_prompt}

DOCUMENT CONTENT:
==================================================

{document_text}

==================================================
END OF DOCUMENT

INSTRUCTIONS:

1. Answer the user's request using the supplied
   document content.

2. Do not claim that the document was not provided.

3. Do not invent information that is not supported
   by the document.

4. If requested information is not present in the
   document, clearly state that it was not found.

5. Preserve important names, numbers, dates,
   technical terms and facts.

6. If summarization is requested, identify the
   important points instead of simply repeating
   the entire document.

7. Keep the answer relevant to the user's request.

8. When the document contains structured data,
   preserve the meaning of that structure.

9. If OCR was used and a word appears uncertain,
   do not invent a replacement for it.
""".strip()


# ============================================================
# PREPARE DOCUMENT FOR AI
# ============================================================

def prepare_document_for_ai(
    file_path: str,
    user_prompt: str,
    original_filename: Optional[str] = None,
) -> dict:

    # ========================================================
    # EXTRACT
    # ========================================================

    document = (
        extract_document(
            file_path
        )
    )

    # ========================================================
    # FILE NAME
    # ========================================================

    filename = (

        original_filename

        or

        document[
            "filename"
        ]
    )

    # ========================================================
    # BUILD AI PROMPT
    # ========================================================

    ai_prompt = (
        build_document_prompt(

            user_prompt=
                user_prompt,

            filename=
                filename,

            document_text=
                document[
                    "text"
                ],

            extraction_method=
                document.get(
                    "extraction_method",
                    "native",
                ),
        )
    )

    # ========================================================
    # RESULT
    # ========================================================

    return {

        "document":
            document,

        "ai_prompt":
            ai_prompt,
    }


# ============================================================
# DOCUMENT SERVICE STATUS
# ============================================================

def get_document_service_status() -> dict:

    ocr_status = {

        "available":
            False,
    }

    if (
        OCR_SERVICE_AVAILABLE

        and

        get_ocr_service_status
        is not None
    ):

        try:

            ocr_status = (
                get_ocr_service_status()
            )

        except Exception as error:

            ocr_status = {

                "available":
                    False,

                "error":
                    str(
                        error
                    ),
            }

    return {

        "available":
            True,

        "supported_extensions":
            sorted(
                SUPPORTED_DOCUMENT_EXTENSIONS
            ),

        "max_document_size":
            MAX_DOCUMENT_SIZE,

        "max_extracted_characters":
            MAX_EXTRACTED_CHARACTERS,

        "minimum_pdf_text_length":
            MIN_PDF_TEXT_LENGTH,

        "pdf_ocr_enabled":
            ENABLE_PDF_OCR,

        "ocr_service":
            ocr_status,
    }