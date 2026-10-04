# ============================================================
# MULTI AI RESPONSE COMPARATOR
# MCA PROJECT
#
# Backend:
#   FastAPI
#   MongoDB
#   JWT Authentication
#
# Features:
#   1. Authentication
#   2. Multi-AI Text Comparison
#   3. Multi-AI Image Comparison
#   4. Document Analysis
#   5. Scanned PDF OCR
#   6. Best Response Selection
#   7. Individual AI Chat
#   8. Conversation History
#   9. File / Image Upload
#   10. Smart AI Router
#   11. Weighted Response Evaluation
# ============================================================


# ============================================================
# IMPORTS
# ============================================================

import os
import base64
import time
import uuid

from concurrent.futures import ThreadPoolExecutor, as_completed

from datetime import (
    datetime,
    timezone,
)

from pathlib import Path
from typing import Optional

from bson import ObjectId
from dotenv import load_dotenv

from fastapi import (
    Depends,
    FastAPI,
    File,
    HTTPException,
    UploadFile,
)

from fastapi.middleware.cors import (
    CORSMiddleware,
)

from fastapi.responses import (
    FileResponse,
)

from fastapi.staticfiles import StaticFiles

from pydantic import (
    BaseModel,
    Field,
)


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()


# ============================================================
# AUTHENTICATION
# ============================================================

from auth import (
    router as auth_router,
    get_current_user,
)

# ============================================================
# ADMIN ROUTER
# ============================================================
from admin import router as admin_router




# ============================================================
# DATABASE
# ============================================================

from database import db


# ============================================================
# GEMINI
# ============================================================

try:
    from services.gemini_service import (
        get_gemini_response,
    )

    GEMINI_AVAILABLE = True

except Exception as error:
    print(
        "Gemini import error:",
        error,
    )

    GEMINI_AVAILABLE = False
    get_gemini_response = None


# ============================================================
# OPENROUTER
# ============================================================

try:
    from services.openrouter_service import (
        get_openrouter_response,
    )

    OPENROUTER_AVAILABLE = True

except Exception as error:
    print(
        "OpenRouter import error:",
        error,
    )

    OPENROUTER_AVAILABLE = False
    get_openrouter_response = None


# ============================================================
# DEEPSEEK
# ============================================================

try:
    from services.deepseek_service import (
        get_deepseek_response,
    )

    DEEPSEEK_AVAILABLE = True

except Exception as error:
    print(
        "DeepSeek import error:",
        error,
    )

    DEEPSEEK_AVAILABLE = False
    get_deepseek_response = None


# ============================================================
# QWEN
# ============================================================

try:
    from services.qwen_service import (
        get_qwen_response,
    )

    QWEN_AVAILABLE = True

except Exception as error:
    print(
        "Qwen import error:",
        error,
    )

    QWEN_AVAILABLE = False
    get_qwen_response = None


# ============================================================
# FALLBACK SERVICE
# ============================================================

from services.fallback_service import (
    get_fallback_response,
    is_temporary_error,
)


# ============================================================
# SMART ROUTER
# ============================================================

from services.smart_router import (
    select_model,
)


# ============================================================
# DOCUMENT SERVICE + OCR
# ============================================================

try:
    from services.document_service import (
        prepare_document_for_ai,
        get_document_service_status,
    )

    DOCUMENT_AVAILABLE = True

except Exception as error:
    print(
        "Document service import error:",
        error,
    )

    DOCUMENT_AVAILABLE = False
    prepare_document_for_ai = None
    get_document_service_status = None


# ============================================================
# VISION AI
# ============================================================

try:
    from services.vision_service import (
        get_vision_response,
        get_vision_responses,
    )

    VISION_AVAILABLE = True

except Exception as error:
    print(
        "Vision import error:",
        error,
    )

    VISION_AVAILABLE = False
    get_vision_response = None
    get_vision_responses = None




# ============================================================
# IMAGE GENERATION
# ============================================================

try:
    from services.image_generation_service import (
        generate_image,
        get_image_generation_status,
    )

    IMAGE_GENERATION_AVAILABLE = True

except Exception as error:
    print("Image generation import error:", error)

    IMAGE_GENERATION_AVAILABLE = False
    generate_image = None
    get_image_generation_status = None


# ============================================================
# WEB SEARCH
# ============================================================

try:
    from services.web_search_service import (
        prepare_prompt_with_web_search,
        get_web_search_status,
    )

    WEB_SEARCH_AVAILABLE = True

except Exception as error:
    print("Web search import error:", error)

    WEB_SEARCH_AVAILABLE = False
    prepare_prompt_with_web_search = None
    get_web_search_status = None


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="Multi AI Response Comparator",
    description=(
        "MCA Project - Compare responses from multiple "
        "AI models and automatically select the best response."
    ),
    version="7.2.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://multi-ai-comparator-iota.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# AUTH ROUTER
# ============================================================

app.include_router(
    auth_router
)

# ============================================================
# DATABASE COLLECTIONS
# ============================================================

history_collection = db["history"]
uploads_collection = db["uploads"]
image_history_collection = db["image_generations"]
users_collection = db["users"]
admin_logs_collection = db["admin_logs"]
ai_models_collection = db["ai_models"]
prompt_library_collection = db["prompt_library"]


# ============================================================
# UPLOAD CONFIGURATION
# ============================================================

UPLOAD_DIR = Path(
    "uploads"
)

UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

# ============================================================
# GENERATED IMAGE STORAGE
# ============================================================

GENERATED_IMAGE_DIR = Path("generated_images")
GENERATED_IMAGE_DIR.mkdir(
    parents=True,
    exist_ok=True,
)

app.mount(
    "/generated-images",
    StaticFiles(directory=str(GENERATED_IMAGE_DIR)),
    name="generated-images",
)

MAX_FILE_SIZE = (
    10 * 1024 * 1024
)

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".docx",
    ".csv",
    ".json",
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
}

ALLOWED_IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
}

ALLOWED_DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".docx",
    ".csv",
    ".json",
}


# ============================================================
# REQUEST MODELS
# ============================================================

class CompareRequest(
    BaseModel
):
    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
    )

    mode: Optional[str] = (
        "Fast Compare"
    )

    file_id: Optional[str] = None
    web_search: bool = False


class ChatRequest(
    BaseModel
):
    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
    )

    model: str
    file_id: Optional[str] = None
    web_search: bool = False




class ImageGenerationRequest(BaseModel):
    prompt: str = Field(
        ...,
        min_length=1,
        max_length=4000,
    )
    style: Optional[str] = "realistic"
    aspect_ratio: Optional[str] = "1:1"



# ============================================================
# PROMPT LIBRARY + PROMPT ENHANCER MODELS
# ============================================================

class PromptLibraryCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    prompt: str = Field(..., min_length=1, max_length=10000)
    category: str = Field(default="General", max_length=60)
    favorite: bool = False


class PromptLibraryUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    prompt: Optional[str] = Field(default=None, min_length=1, max_length=10000)
    category: Optional[str] = Field(default=None, max_length=60)
    favorite: Optional[bool] = None


class PromptEnhanceRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=10000)


# ============================================================
# USER ID
# ============================================================

def get_user_id(
    current_user: dict,
) -> str:

    user_id = (
        current_user.get("id")
        or current_user.get("_id")
        or current_user.get("sub")
    )

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail=(
                "Unable to identify "
                "authenticated user"
            ),
        )

    return str(
        user_id
    )


# ============================================================
# USER / ADMIN HELPERS
# ============================================================

def find_authenticated_user(current_user: dict):
    """Resolve the authenticated JWT user against the MongoDB users collection."""
    user_id = get_user_id(current_user)
    user = None

    if ObjectId.is_valid(user_id):
        user = users_collection.find_one({"_id": ObjectId(user_id)})

    if user is None:
        user = users_collection.find_one({"id": user_id})

    if user is None and current_user.get("email"):
        user = users_collection.find_one({"email": current_user.get("email")})

    if user is None:
        raise HTTPException(status_code=401, detail="Authenticated user was not found.")

    return user


def get_admin_user(current_user: dict = Depends(get_current_user)):
    """Require an authenticated MongoDB user whose role is admin."""
    user = find_authenticated_user(current_user)
    role = str(user.get("role", "user")).strip().lower()

    if role != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required.")

    return user


def serialize_user(document: dict):
    if not document:
        return None

    return {
        "id": str(document.get("_id") or document.get("id") or ""),
        "name": document.get("name") or document.get("username") or "",
        "email": document.get("email", ""),
        "role": str(document.get("role", "user")).lower(),
    }


# ============================================================
# OBJECT ID
# ============================================================

def create_object_id(
    value: str,
):
    try:
        return ObjectId(
            value
        )

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid ID",
        )


# ============================================================
# GENERATED IMAGE HISTORY HELPERS
# ============================================================

def serialize_image_history(document: dict):
    if not document:
        return None

    item = dict(document)

    if "_id" in item:
        item["id"] = str(item.pop("_id"))

    created_at = item.get("created_at")

    if isinstance(created_at, datetime):
        item["created_at"] = created_at.isoformat()

    return item


def save_generated_image_file(image_value: str) -> str:
    """
    Save base64/data-URL image data and return a public URL path.
    """
    if not image_value:
        raise ValueError("Generated image data is empty.")

    value = str(image_value).strip()
    mime_type = "image/png"
    encoded = value

    if value.startswith("data:"):
        header, encoded = value.split(",", 1)

        if ";" in header:
            mime_type = (
                header[5:].split(";", 1)[0].strip()
                or "image/png"
            )

    extension = {
        "image/png": ".png",
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/webp": ".webp",
    }.get(mime_type.lower(), ".png")

    try:
        image_bytes = base64.b64decode(
            encoded,
            validate=True,
        )
    except Exception as error:
        raise ValueError(
            "Generated image is not valid base64 data."
        ) from error

    if not image_bytes:
        raise ValueError("Generated image data is empty.")

    filename = f"{uuid.uuid4().hex}{extension}"
    file_path = GENERATED_IMAGE_DIR / filename
    file_path.write_bytes(image_bytes)

    return f"/generated-images/{filename}"


def delete_generated_image_file(image_url: str):
    if not image_url:
        return

    prefix = "/generated-images/"

    if not image_url.startswith(prefix):
        return

    filename = Path(image_url[len(prefix):]).name

    if not filename:
        return

    file_path = GENERATED_IMAGE_DIR / filename

    try:
        if file_path.exists():
            file_path.unlink()
    except Exception as error:
        print("Generated image file delete error:", error)


# ============================================================
# FILE TYPE
# ============================================================

def get_file_type(
    extension: str,
) -> str:

    extension = (
        extension.lower()
    )

    if (
        extension
        in ALLOWED_IMAGE_EXTENSIONS
    ):
        return "image"

    if (
        extension
        in ALLOWED_DOCUMENT_EXTENSIONS
    ):
        return "document"

    return "unknown"


# ============================================================
# FILE SIZE
# ============================================================

def format_file_size(
    size: int,
) -> str:

    if size < 1024:
        return f"{size} B"

    if size < (
        1024 * 1024
    ):
        return (
            f"{size / 1024:.2f} KB"
        )

    return (
        f"{size / (1024 * 1024):.2f} MB"
    )


# ============================================================
# GET USER UPLOAD
# ============================================================

def get_user_upload(
    file_id: str,
    user_id: str,
):

    object_id = (
        create_object_id(
            file_id
        )
    )

    document = (
        uploads_collection.find_one(
            {
                "_id": object_id,
                "user_id": user_id,
            }
        )
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail=(
                "Uploaded file not found"
            ),
        )

    file_path = Path(
        document.get(
            "path",
            "",
        )
    )

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail=(
                "Uploaded file metadata exists, "
                "but the physical file was not found."
            ),
        )

    return (
        document,
        file_path,
    )


# ============================================================
# PREPARE ATTACHMENT
# UPDATED: DOCUMENT + OCR METADATA
# ============================================================

def prepare_prompt_with_attachment(
    prompt: str,
    file_id: Optional[str],
    user_id: str,
):

    # ========================================================
    # NO FILE
    # ========================================================

    if not file_id:
        return (
            prompt,
            None,
        )

    # ========================================================
    # GET FILE
    # ========================================================

    document, file_path = (
        get_user_upload(
            file_id,
            user_id,
        )
    )

    extension = (
        document.get(
            "extension",
            "",
        )
        .lower()
    )

    file_type = (
        document.get(
            "file_type",
            "document",
        )
    )

    filename = (
        document.get(
            "original_filename",
            file_path.name,
        )
    )

    file_size = (
        document.get(
            "size",
            0,
        )
    )

    # ========================================================
    # BASIC INFORMATION
    # ========================================================

    attachment_info = {
        "id": file_id,
        "name": filename,
        "type": file_type,
        "extension": extension,
        "size": file_size,
        "formatted_size": (
            format_file_size(
                file_size
            )
        ),
    }

    # ========================================================
    # IMAGE
    # ========================================================

    if file_type == "image":

        attachment_info[
            "path"
        ] = str(
            file_path
        )

        attachment_info[
            "analysis_type"
        ] = "vision"

        return (
            prompt,
            attachment_info,
        )

    # ========================================================
    # DOCUMENT
    # ========================================================

    if file_type == "document":

        if (
            not DOCUMENT_AVAILABLE
            or
            prepare_document_for_ai
            is None
        ):
            raise HTTPException(
                status_code=500,
                detail=(
                    "Document analysis service "
                    "is unavailable."
                ),
            )

        # ====================================================
        # PROCESS DOCUMENT
        # ====================================================

        try:
            processed = (
                prepare_document_for_ai(
                    file_path=str(
                        file_path
                    ),
                    user_prompt=prompt,
                    original_filename=filename,
                )
            )

        except Exception as error:

            print(
                "Document processing error:",
                error,
            )

            raise HTTPException(
                status_code=400,
                detail=str(
                    error
                ),
            )

        # ====================================================
        # VALIDATE DOCUMENT SERVICE RESULT
        # ====================================================

        if not isinstance(
            processed,
            dict,
        ):
            raise HTTPException(
                status_code=500,
                detail=(
                    "Document service returned "
                    "an invalid result."
                ),
            )

        document_data = (
            processed.get(
                "document"
            )
        )

        ai_prompt = (
            processed.get(
                "ai_prompt"
            )
        )

        if not isinstance(
            document_data,
            dict,
        ):
            raise HTTPException(
                status_code=500,
                detail=(
                    "Document service did not "
                    "return document metadata."
                ),
            )

        if not ai_prompt:
            raise HTTPException(
                status_code=500,
                detail=(
                    "Document service did not "
                    "generate an AI prompt."
                ),
            )

        # ====================================================
        # GENERAL DOCUMENT INFORMATION
        # ====================================================

        attachment_info[
            "analysis_type"
        ] = "document"

        attachment_info[
            "word_count"
        ] = document_data.get(
            "word_count",
            0,
        )

        attachment_info[
            "character_count"
        ] = document_data.get(
            "character_count",
            0,
        )

        attachment_info[
            "page_count"
        ] = document_data.get(
            "page_count"
        )

        attachment_info[
            "truncated"
        ] = document_data.get(
            "truncated",
            False,
        )

        # ====================================================
        # EXTRACTION METHOD
        # ====================================================

        extraction_method = (
            document_data.get(
                "extraction_method",
                "native",
            )
        )

        attachment_info[
            "extraction_method"
        ] = extraction_method

        # ====================================================
        # OCR METADATA
        # ====================================================

        ocr_used = bool(
            document_data.get(
                "ocr_used",
                False,
            )
        )

        attachment_info[
            "ocr_used"
        ] = ocr_used

        attachment_info[
            "ocr_provider"
        ] = document_data.get(
            "ocr_provider"
        )

        attachment_info[
            "ocr_model"
        ] = document_data.get(
            "ocr_model"
        )

        attachment_info[
            "ocr_fallback_used"
        ] = document_data.get(
            "ocr_fallback_used",
            False,
        )

        attachment_info[
            "ocr_processed_pages"
        ] = document_data.get(
            "ocr_processed_pages",
            0,
        )

        attachment_info[
            "ocr_successful_pages"
        ] = document_data.get(
            "ocr_successful_pages",
            0,
        )

        attachment_info[
            "ocr_failed_pages"
        ] = document_data.get(
            "ocr_failed_pages",
            0,
        )

        attachment_info[
            "ocr_truncated_pages"
        ] = document_data.get(
            "ocr_truncated_pages",
            False,
        )

        attachment_info[
            "ocr_time"
        ] = document_data.get(
            "ocr_time",
            0,
        )

        # ====================================================
        # NATIVE EXTRACTION ERROR
        # ====================================================

        native_error = (
            document_data.get(
                "native_extraction_error"
            )
        )

        if native_error:
            attachment_info[
                "native_extraction_error"
            ] = native_error

        # ====================================================
        # PROCESSING STATUS
        # ====================================================

        if ocr_used:

            successful_pages = (
                attachment_info.get(
                    "ocr_successful_pages",
                    0,
                )
            )

            processed_pages = (
                attachment_info.get(
                    "ocr_processed_pages",
                    0,
                )
            )

            attachment_info[
                "processing_status"
            ] = "OCR completed"

            attachment_info[
                "processing_description"
            ] = (
                "Scanned PDF processed with "
                "Vision OCR. "
                f"{successful_pages}/"
                f"{processed_pages} pages "
                "contained readable text."
            )

        else:

            attachment_info[
                "processing_status"
            ] = "Text extracted"

            attachment_info[
                "processing_description"
            ] = (
                "Document text was extracted "
                "directly without OCR."
            )

        # ====================================================
        # LOG
        # ====================================================

        print(
            "Document prepared:",
            filename,
        )

        print(
            "Extraction method:",
            extraction_method,
        )

        print(
            "OCR used:",
            ocr_used,
        )

        if ocr_used:

            print(
                "OCR provider:",
                attachment_info.get(
                    "ocr_provider"
                ),
            )

            print(
                "OCR model:",
                attachment_info.get(
                    "ocr_model"
                ),
            )

            print(
                "OCR pages:",
                (
                    f"{attachment_info.get('ocr_successful_pages', 0)}"
                    "/"
                    f"{attachment_info.get('ocr_processed_pages', 0)}"
                ),
            )

            print(
                "OCR time:",
                attachment_info.get(
                    "ocr_time",
                    0,
                ),
                "seconds",
            )

        return (
            ai_prompt,
            attachment_info,
        )

    # ========================================================
    # UNKNOWN
    # ========================================================

    raise HTTPException(
        status_code=400,
        detail=(
            "Unsupported attachment type."
        ),
    )


# ============================================================
# SINGLE VISION MODEL
# ============================================================

def run_vision_model(
    prompt: str,
    image_path: str,
):

    start = (
        time.perf_counter()
    )

    if (
        not VISION_AVAILABLE
        or
        get_vision_response is None
    ):

        return {
            "model": "Vision AI",
            "model_id": "vision",
            "status": "error",
            "response": None,
            "response_time": 0,
            "word_count": 0,
            "error": (
                "Vision AI service is not configured."
            ),
            "fallback_used": False,
            "actual_model": None,
            "provider": None,
            "primary_error": (
                "Vision AI service is not configured."
            ),
        }

    try:

        vision_result = (
            get_vision_response(
                prompt=prompt,
                image_path=image_path,
            )
        )

        elapsed = round(
            time.perf_counter()
            - start,
            3,
        )

        response_text = str(
            vision_result.get(
                "response",
                "",
            )
        ).strip()

        if not response_text:
            raise RuntimeError(
                "Vision AI returned "
                "an empty response."
            )

        return {
            "model": "Vision AI",
            "model_id": "vision",
            "status": "success",
            "response": response_text,
            "response_time": elapsed,
            "word_count": len(
                response_text.split()
            ),
            "error": None,
            "fallback_used": (
                vision_result.get(
                    "fallback_used",
                    False,
                )
            ),
            "actual_model": (
                vision_result.get(
                    "actual_model"
                )
            ),
            "provider": (
                vision_result.get(
                    "provider"
                )
            ),
            "primary_error": (
                vision_result.get(
                    "primary_error"
                )
            ),
        }

    except Exception as error:

        elapsed = round(
            time.perf_counter()
            - start,
            3,
        )

        error_message = str(
            error
        )

        status = (
            "rate_limited"
            if "429" in error_message
            else "error"
        )

        return {
            "model": "Vision AI",
            "model_id": "vision",
            "status": status,
            "response": None,
            "response_time": elapsed,
            "word_count": 0,
            "error": error_message,
            "fallback_used": False,
            "actual_model": None,
            "provider": None,
            "primary_error": error_message,
        }


# ============================================================
# MULTI VISION COMPARISON
# ============================================================

def run_vision_comparison(
    prompt: str,
    image_path: str,
):

    if (
        not VISION_AVAILABLE
        or
        get_vision_responses is None
    ):

        return [
            {
                "model": "Gemini Vision",
                "model_id": "gemini_vision",
                "status": "error",
                "response": None,
                "response_time": 0,
                "word_count": 0,
                "error": (
                    "Vision AI service is not configured."
                ),
                "fallback_used": False,
                "actual_model": None,
                "provider": "Google Gemini",
                "primary_error": (
                    "Vision AI service is not configured."
                ),
            },
            {
                "model": "OpenRouter Vision",
                "model_id": "openrouter_vision",
                "status": "error",
                "response": None,
                "response_time": 0,
                "word_count": 0,
                "error": (
                    "Vision AI service is not configured."
                ),
                "fallback_used": False,
                "actual_model": None,
                "provider": "OpenRouter",
                "primary_error": (
                    "Vision AI service is not configured."
                ),
            },
        ]

    try:

        raw_results = (
            get_vision_responses(
                prompt=prompt,
                image_path=image_path,
            )
        )

        results = []

        for item in raw_results:

            model_name = (
                item.get(
                    "model",
                    "Vision AI",
                )
            )

            model_id = (
                item.get(
                    "model_id"
                )
            )

            if not model_id:

                if (
                    model_name
                    == "Gemini Vision"
                ):
                    model_id = (
                        "gemini_vision"
                    )

                elif (
                    model_name
                    == "OpenRouter Vision"
                ):
                    model_id = (
                        "openrouter_vision"
                    )

                else:
                    model_id = (
                        model_name
                        .lower()
                        .replace(
                            " ",
                            "_",
                        )
                    )

            status = (
                item.get(
                    "status",
                    "error",
                )
            )

            response_text = str(
                item.get(
                    "response"
                )
                or ""
            ).strip()

            if (
                status == "success"
                and
                response_text
            ):

                results.append(
                    {
                        "model": model_name,
                        "model_id": model_id,
                        "status": "success",
                        "response": response_text,
                        "response_time": (
                            item.get(
                                "response_time",
                                0,
                            )
                        ),
                        "word_count": len(
                            response_text.split()
                        ),
                        "error": None,
                        "fallback_used": (
                            item.get(
                                "fallback_used",
                                False,
                            )
                        ),
                        "actual_model": (
                            item.get(
                                "actual_model"
                            )
                        ),
                        "provider": (
                            item.get(
                                "provider"
                            )
                        ),
                        "primary_error": (
                            item.get(
                                "primary_error"
                            )
                        ),
                    }
                )

            else:

                error_message = (
                    item.get(
                        "error"
                    )
                    or
                    "Vision model failed."
                )

                results.append(
                    {
                        "model": model_name,
                        "model_id": model_id,
                        "status": status,
                        "response": None,
                        "response_time": (
                            item.get(
                                "response_time",
                                0,
                            )
                        ),
                        "word_count": 0,
                        "error": str(
                            error_message
                        ),
                        "fallback_used": (
                            item.get(
                                "fallback_used",
                                False,
                            )
                        ),
                        "actual_model": (
                            item.get(
                                "actual_model"
                            )
                        ),
                        "provider": (
                            item.get(
                                "provider"
                            )
                        ),
                        "primary_error": (
                            item.get(
                                "primary_error"
                            )
                        ),
                    }
                )

        return results

    except Exception as error:

        return [
            {
                "model": (
                    "Vision Comparison"
                ),
                "model_id": "vision",
                "status": "error",
                "response": None,
                "response_time": 0,
                "word_count": 0,
                "error": str(
                    error
                ),
                "fallback_used": False,
                "actual_model": None,
                "provider": None,
                "primary_error": str(
                    error
                ),
            }
        ]



# ============================================================
# PROMPT LIBRARY + PROMPT ENHANCER
# ============================================================

def serialize_prompt_library(document: dict):
    if not document:
        return None

    return {
        "id": str(document.get("_id", "")),
        "title": document.get("title", ""),
        "prompt": document.get("prompt", ""),
        "category": document.get("category", "General"),
        "favorite": bool(document.get("favorite", False)),
        "created_at": (
            document.get("created_at").isoformat()
            if isinstance(document.get("created_at"), datetime)
            else document.get("created_at")
        ),
        "updated_at": (
            document.get("updated_at").isoformat()
            if isinstance(document.get("updated_at"), datetime)
            else document.get("updated_at")
        ),
    }


@app.get("/prompts")
async def get_prompt_library(
    search: Optional[str] = None,
    category: Optional[str] = None,
    favorite: Optional[bool] = None,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    query = {"user_id": user_id}

    if search and search.strip():
        escaped = __import__("re").escape(search.strip())
        query["$or"] = [
            {"title": {"$regex": escaped, "$options": "i"}},
            {"prompt": {"$regex": escaped, "$options": "i"}},
            {"category": {"$regex": escaped, "$options": "i"}},
        ]

    if category and category.strip() and category.strip().lower() != "all":
        query["category"] = category.strip()

    if favorite is not None:
        query["favorite"] = favorite

    documents = (
        prompt_library_collection
        .find(query)
        .sort([("favorite", -1), ("updated_at", -1)])
    )

    return {
        "status": "success",
        "prompts": [serialize_prompt_library(item) for item in documents],
    }


@app.post("/prompts")
async def create_prompt_library_item(
    request: PromptLibraryCreate,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    now = datetime.now(timezone.utc)

    document = {
        "user_id": user_id,
        "title": request.title.strip(),
        "prompt": request.prompt.strip(),
        "category": request.category.strip() or "General",
        "favorite": request.favorite,
        "created_at": now,
        "updated_at": now,
    }

    result = prompt_library_collection.insert_one(document)
    document["_id"] = result.inserted_id

    return {
        "status": "success",
        "message": "Prompt saved successfully.",
        "prompt": serialize_prompt_library(document),
    }


@app.patch("/prompts/{prompt_id}")
async def update_prompt_library_item(
    prompt_id: str,
    request: PromptLibraryUpdate,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    object_id = create_object_id(prompt_id)

    existing = prompt_library_collection.find_one({
        "_id": object_id,
        "user_id": user_id,
    })
    if not existing:
        raise HTTPException(status_code=404, detail="Prompt not found.")

    changes = request.model_dump(exclude_unset=True)

    for key in ("title", "prompt", "category"):
        if key in changes and isinstance(changes[key], str):
            changes[key] = changes[key].strip()

    if "category" in changes and not changes["category"]:
        changes["category"] = "General"

    changes["updated_at"] = datetime.now(timezone.utc)

    prompt_library_collection.update_one(
        {"_id": object_id, "user_id": user_id},
        {"$set": changes},
    )

    updated = prompt_library_collection.find_one({
        "_id": object_id,
        "user_id": user_id,
    })

    return {
        "status": "success",
        "message": "Prompt updated successfully.",
        "prompt": serialize_prompt_library(updated),
    }


@app.delete("/prompts/{prompt_id}")
async def delete_prompt_library_item(
    prompt_id: str,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    object_id = create_object_id(prompt_id)

    result = prompt_library_collection.delete_one({
        "_id": object_id,
        "user_id": user_id,
    })

    if result.deleted_count != 1:
        raise HTTPException(status_code=404, detail="Prompt not found.")

    return {
        "status": "success",
        "message": "Prompt deleted successfully.",
    }


def build_prompt_enhancer_instruction(prompt: str) -> str:
    return (
        "You are a prompt optimization assistant. Rewrite the user's prompt "
        "into a clearer, more specific, well-structured AI prompt. Preserve "
        "the original intent and facts. Do not answer the prompt itself. "
        "Return only the improved prompt, with no introduction, quotation "
        "marks, or explanation.\n\n"
        f"Original prompt:\n{prompt.strip()}"
    )


@app.post("/prompt-enhance")
async def enhance_user_prompt(
    request: PromptEnhanceRequest,
    current_user: dict = Depends(get_current_user),
):
    original_prompt = request.prompt.strip()
    enhancer_prompt = build_prompt_enhancer_instruction(original_prompt)

    candidates = []

    if GEMINI_AVAILABLE and get_gemini_response is not None and is_model_enabled("gemini"):
        candidates.append(("Gemini", get_gemini_response))

    if OPENROUTER_AVAILABLE and get_openrouter_response is not None and is_model_enabled("openrouter"):
        candidates.append(("OpenRouter", get_openrouter_response))

    if DEEPSEEK_AVAILABLE and get_deepseek_response is not None and is_model_enabled("deepseek"):
        candidates.append(("DeepSeek", get_deepseek_response))

    if QWEN_AVAILABLE and get_qwen_response is not None and is_model_enabled("qwen"):
        candidates.append(("Qwen", get_qwen_response))

    if not candidates:
        raise HTTPException(
            status_code=503,
            detail="No AI model is currently available for prompt enhancement.",
        )

    errors = []

    for model_name, model_function in candidates:
        try:
            result = model_function(enhancer_prompt)

            if isinstance(result, dict):
                enhanced = str(
                    result.get("response")
                    or result.get("text")
                    or result.get("content")
                    or ""
                ).strip()
            else:
                enhanced = str(result or "").strip()

            if enhanced:
                return {
                    "status": "success",
                    "original_prompt": original_prompt,
                    "enhanced_prompt": enhanced,
                    "model": model_name,
                }

            errors.append(f"{model_name}: empty response")

        except Exception as error:
            errors.append(f"{model_name}: {error}")

    raise HTTPException(
        status_code=502,
        detail="Prompt enhancement failed. " + " | ".join(errors[:3]),
    )


# ============================================================
# ROOT
# ============================================================

@app.get("/")
async def root():

    database_status = (
        "MongoDB connected"
    )

    try:
        db.command(
            "ping"
        )

    except Exception:
        database_status = (
            "MongoDB disconnected"
        )

    return {
        "application": (
            "Multi AI Response Comparator"
        ),
        "version": "7.2.0",
        "status": "running",
        "database": database_status,

        "models": [
            "Auto Select",
            "Gemini",
            "OpenRouter Free Model",
            "DeepSeek",
            "Qwen",
            "Gemini Vision",
            "OpenRouter Vision",
        ],

        "features": [
            "Authentication",
            "Multi AI Comparison",
            "Multi AI Image Comparison",
            "Document Analysis",
            "Scanned PDF OCR",
            "Best Answer Selection",
            "Individual AI Chat",
            "Conversation History",
            "File Upload",
            "Smart AI Router",
            "Vision AI",
        ],
    }


# ============================================================
# HEALTH
# ============================================================

@app.get("/health")
async def health():

    mongo = False

    try:
        db.command(
            "ping"
        )
        mongo = True

    except Exception:
        mongo = False

    # ========================================================
    # DOCUMENT / OCR STATUS
    # ========================================================

    document_status = {
        "available": False,
    }

    if (
        DOCUMENT_AVAILABLE
        and
        get_document_service_status
        is not None
    ):

        try:
            document_status = (
                get_document_service_status()
            )

        except Exception as error:
            document_status = {
                "available": False,
                "error": str(
                    error
                ),
            }

    return {
        "status": "healthy",
        "mongodb": mongo,
        "gemini": GEMINI_AVAILABLE,
        "openrouter": OPENROUTER_AVAILABLE,
        "deepseek": DEEPSEEK_AVAILABLE,
        "qwen": QWEN_AVAILABLE,
        "vision": VISION_AVAILABLE,
        "image_generation": IMAGE_GENERATION_AVAILABLE,
        "web_search": WEB_SEARCH_AVAILABLE,
        "document": DOCUMENT_AVAILABLE,
        "document_ocr": document_status,

        "multi_vision": (
            VISION_AVAILABLE
            and
            get_vision_responses is not None
        ),
    }


# ============================================================
# AUTHENTICATED USER PROFILE
# ============================================================

@app.get("/auth/me")
async def authenticated_user_profile(
    current_user: dict = Depends(get_current_user),
):
    user = find_authenticated_user(current_user)
    return serialize_user(user)


# ============================================================
# ADMIN OVERVIEW
# ============================================================

@app.get("/admin/overview")
async def admin_overview(
    admin_user: dict = Depends(get_admin_user),
):
    try:
        db.command("ping")
        database_online = True
    except Exception as error:
        print("Admin MongoDB health check error:", error)
        database_online = False

    try:
        total_users = users_collection.count_documents({})
        total_admins = users_collection.count_documents({"role": {"$regex": "^admin$", "$options": "i"}})
        total_history = history_collection.count_documents({})
        total_comparisons = history_collection.count_documents({"interaction_type": "comparison"})
        total_chats = history_collection.count_documents({"interaction_type": "chat"})
        total_uploads = uploads_collection.count_documents({})
        total_images = image_history_collection.count_documents({})
        total_web_searches = history_collection.count_documents({"web_search.enabled": True})
    except Exception as error:
        print("Admin statistics error:", error)
        raise HTTPException(status_code=500, detail="Unable to load administrator statistics.")

    services = {
        "backend": {"status": "online", "available": True},
        "database": {"status": "online" if database_online else "offline", "available": database_online},
        "gemini": {"status": "online" if GEMINI_AVAILABLE else "offline", "available": GEMINI_AVAILABLE},
        "openrouter": {"status": "online" if OPENROUTER_AVAILABLE else "offline", "available": OPENROUTER_AVAILABLE},
        "deepseek": {"status": "online" if DEEPSEEK_AVAILABLE else "offline", "available": DEEPSEEK_AVAILABLE},
        "qwen": {"status": "online" if QWEN_AVAILABLE else "offline", "available": QWEN_AVAILABLE},
        "vision": {"status": "online" if VISION_AVAILABLE else "offline", "available": VISION_AVAILABLE},
        "image_generation": {"status": "online" if IMAGE_GENERATION_AVAILABLE else "offline", "available": IMAGE_GENERATION_AVAILABLE},
        "web_search": {"status": "online" if WEB_SEARCH_AVAILABLE else "offline", "available": WEB_SEARCH_AVAILABLE},
        "document_analysis": {"status": "online" if DOCUMENT_AVAILABLE else "offline", "available": DOCUMENT_AVAILABLE},
    }

    return {
        "status": "success",
        "admin": serialize_user(admin_user),
        "stats": {
            "users": total_users,
            "admins": total_admins,
            "history": total_history,
            "comparisons": total_comparisons,
            "chats": total_chats,
            "uploads": total_uploads,
            "images": total_images,
            "web_searches": total_web_searches,
        },
        "services": services,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }



# ============================================================
# ADMIN USER MANAGEMENT MODELS
# ============================================================

class AdminRoleUpdate(BaseModel):
    role: str


class AdminStatusUpdate(BaseModel):
    is_active: bool


def serialize_admin_user(document: dict):
    """Serialize a MongoDB user document for the admin dashboard."""
    if not document:
        return None

    def serialize_datetime(value):
        if isinstance(value, datetime):
            return value.isoformat()
        return value

    return {
        "id": str(document.get("_id") or document.get("id") or ""),
        "name": document.get("name") or document.get("username") or "",
        "email": document.get("email", ""),
        "role": str(document.get("role", "user")).strip().lower(),
        "is_active": document.get("is_active", True),
        "email_verified": document.get("email_verified", False),
        "auth_provider": document.get("auth_provider", "local"),
        "created_at": serialize_datetime(document.get("created_at")),
        "updated_at": serialize_datetime(document.get("updated_at")),
        "last_login_at": serialize_datetime(document.get("last_login_at")),
    }


# ============================================================
# ADMIN - LIST USERS
# ============================================================

@app.get("/admin/users")
async def admin_get_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    status_filter: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    admin_user: dict = Depends(get_admin_user),
):
    try:
        page = max(page, 1)
        limit = max(1, min(limit, 100))

        query = {}

        if search:
            search = search.strip()
            if search:
                escaped_search = __import__("re").escape(search)
                query["$or"] = [
                    {"name": {"$regex": escaped_search, "$options": "i"}},
                    {"username": {"$regex": escaped_search, "$options": "i"}},
                    {"email": {"$regex": escaped_search, "$options": "i"}},
                ]

        if role:
            normalized_role = role.strip().lower()
            if normalized_role not in {"user", "admin"}:
                raise HTTPException(
                    status_code=400,
                    detail="Role filter must be 'user' or 'admin'.",
                )
            query["role"] = normalized_role

        if status_filter:
            normalized_status = status_filter.strip().lower()

            if normalized_status == "active":
                query["is_active"] = {"$ne": False}
            elif normalized_status in {"inactive", "disabled"}:
                query["is_active"] = False
            elif normalized_status not in {"all", ""}:
                raise HTTPException(
                    status_code=400,
                    detail="Status filter must be 'active', 'inactive', 'disabled', or 'all'.",
                )

        total = users_collection.count_documents(query)
        skip = (page - 1) * limit

        cursor = (
            users_collection
            .find(query)
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )

        users = [serialize_admin_user(user) for user in cursor]
        total_pages = (total + limit - 1) // limit if total else 0

        return {
            "status": "success",
            "users": users,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": total_pages,
                "has_previous": page > 1,
                "has_next": page < total_pages,
            },
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Admin users error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load users.",
        )


# ============================================================
# ADMIN - GET ONE USER
# ============================================================

@app.get("/admin/users/{user_id}")
async def admin_get_user(
    user_id: str,
    admin_user: dict = Depends(get_admin_user),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    user = users_collection.find_one(
        {"_id": ObjectId(user_id)}
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    return {
        "status": "success",
        "user": serialize_admin_user(user),
    }


# ============================================================
# ADMIN - UPDATE USER ROLE
# ============================================================

@app.patch("/admin/users/{user_id}/role")
async def admin_update_user_role(
    user_id: str,
    request: AdminRoleUpdate,
    admin_user: dict = Depends(get_admin_user),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    new_role = request.role.strip().lower()

    if new_role not in {"user", "admin"}:
        raise HTTPException(
            status_code=400,
            detail="Role must be 'user' or 'admin'.",
        )

    object_id = ObjectId(user_id)
    user = users_collection.find_one({"_id": object_id})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    admin_object_id = admin_user.get("_id")

    if object_id == admin_object_id and new_role != "admin":
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own admin role.",
        )

    old_role = str(user.get("role", "user")).strip().lower()
    now = datetime.now(timezone.utc)

    users_collection.update_one(
        {"_id": object_id},
        {
            "$set": {
                "role": new_role,
                "updated_at": now,
            }
        },
    )

    try:
        admin_logs_collection.insert_one(
            {
                "action": "user_role_changed",
                "admin_id": str(admin_user.get("_id", "")),
                "admin_email": admin_user.get("email", ""),
                "target_user_id": user_id,
                "target_email": user.get("email", ""),
                "old_role": old_role,
                "new_role": new_role,
                "created_at": now,
            }
        )
    except Exception as error:
        print("Admin log error:", error)

    updated_user = users_collection.find_one({"_id": object_id})

    return {
        "status": "success",
        "message": f"User role updated to {new_role}.",
        "user": serialize_admin_user(updated_user),
    }


# ============================================================
# ADMIN - ENABLE / DISABLE USER
# ============================================================

@app.patch("/admin/users/{user_id}/status")
async def admin_update_user_status(
    user_id: str,
    request: AdminStatusUpdate,
    admin_user: dict = Depends(get_admin_user),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    object_id = ObjectId(user_id)
    user = users_collection.find_one({"_id": object_id})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if object_id == admin_user.get("_id") and request.is_active is False:
        raise HTTPException(
            status_code=400,
            detail="You cannot disable your own admin account.",
        )

    now = datetime.now(timezone.utc)

    users_collection.update_one(
        {"_id": object_id},
        {
            "$set": {
                "is_active": request.is_active,
                "updated_at": now,
            }
        },
    )

    try:
        admin_logs_collection.insert_one(
            {
                "action": "user_status_changed",
                "admin_id": str(admin_user.get("_id", "")),
                "admin_email": admin_user.get("email", ""),
                "target_user_id": user_id,
                "target_email": user.get("email", ""),
                "is_active": request.is_active,
                "created_at": now,
            }
        )
    except Exception as error:
        print("Admin log error:", error)

    updated_user = users_collection.find_one({"_id": object_id})

    return {
        "status": "success",
        "message": (
            "User account enabled."
            if request.is_active
            else "User account disabled."
        ),
        "user": serialize_admin_user(updated_user),
    }


# ============================================================
# ADMIN - DELETE USER
# ============================================================

@app.delete("/admin/users/{user_id}")
async def admin_delete_user(
    user_id: str,
    admin_user: dict = Depends(get_admin_user),
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    object_id = ObjectId(user_id)

    if object_id == admin_user.get("_id"):
        raise HTTPException(
            status_code=400,
            detail="You cannot delete your own admin account.",
        )

    user = users_collection.find_one({"_id": object_id})

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    now = datetime.now(timezone.utc)
    user_id_string = str(object_id)

    # Delete user-owned application data.
    # This project stores ownership as the string form of MongoDB _id.
    try:
        history_collection.delete_many({"user_id": user_id_string})
        uploads_collection.delete_many({"user_id": user_id_string})
        image_history_collection.delete_many({"user_id": user_id_string})
    except Exception as error:
        print("Related user data cleanup warning:", error)

    result = users_collection.delete_one({"_id": object_id})

    if result.deleted_count != 1:
        raise HTTPException(
            status_code=500,
            detail="Unable to delete user.",
        )

    try:
        admin_logs_collection.insert_one(
            {
                "action": "user_deleted",
                "admin_id": str(admin_user.get("_id", "")),
                "admin_email": admin_user.get("email", ""),
                "target_user_id": user_id,
                "target_email": user.get("email", ""),
                "created_at": now,
            }
        )
    except Exception as error:
        print("Admin log error:", error)

    return {
        "status": "success",
        "message": "User deleted successfully.",
        "deleted_user": {
            "id": user_id,
            "name": user.get("name") or user.get("username", ""),
            "email": user.get("email", ""),
        },
    }


# ============================================================
# ADMIN - ACTIVITY LOGS
# ============================================================

@app.get("/admin/logs")
async def admin_get_logs(
    page: int = 1,
    limit: int = 30,
    admin_user: dict = Depends(get_admin_user),
):
    page = max(page, 1)
    limit = max(1, min(limit, 100))
    skip = (page - 1) * limit

    try:
        total = admin_logs_collection.count_documents({})

        cursor = (
            admin_logs_collection
            .find({})
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )

        logs = []

        for document in cursor:
            created_at = document.get("created_at")

            if isinstance(created_at, datetime):
                created_at = created_at.isoformat()

            logs.append(
                {
                    "id": str(document.get("_id", "")),
                    "action": document.get("action", ""),
                    "admin_id": document.get("admin_id"),
                    "admin_email": document.get("admin_email"),
                    "target_user_id": document.get("target_user_id"),
                    "target_email": document.get("target_email"),
                    "old_role": document.get("old_role"),
                    "new_role": document.get("new_role"),
                    "is_active": document.get("is_active"),
                    "created_at": created_at,
                }
            )

        total_pages = (total + limit - 1) // limit if total else 0

        return {
            "status": "success",
            "logs": logs,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "total_pages": total_pages,
                "has_previous": page > 1,
                "has_next": page < total_pages,
            },
        }

    except Exception as error:
        print("Admin logs error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to load admin activity logs.",
        )




# ============================================================
# ADMIN - AI MODELS MANAGEMENT
# MongoDB-backed enabled/disabled state + live tests
# ============================================================

AI_MODEL_REGISTRY = {
    "gemini": {
        "name": "Gemini",
        "provider": "Google",
        "model": "gemini-3.6-flash",
        "type": "text",
    },
    "openrouter": {
        "name": "OpenRouter Free Model",
        "provider": "OpenRouter",
        "model": "openrouter/free",
        "type": "text",
    },
    "deepseek": {
        "name": "DeepSeek",
        "provider": "OpenRouter",
        "model": "deepseek/deepseek-chat",
        "type": "text",
    },
    "qwen": {
        "name": "Qwen",
        "provider": "OpenRouter",
        "model": "qwen/qwen3.8-27b:free",
        "type": "text",
    },
    "image_generation": {
        "name": "Image Generator",
        "provider": "Hugging Face",
        "model": os.getenv(
            "HF_IMAGE_MODEL",
            "black-forest-labs/FLUX.1-schnell",
        ),
        "type": "image",
    },
}


class AdminModelStatusUpdate(BaseModel):
    enabled: bool


def get_model_runtime_available(model_id: str) -> bool:
    availability = {
        "gemini": GEMINI_AVAILABLE and get_gemini_response is not None,
        "openrouter": (
            OPENROUTER_AVAILABLE
            and get_openrouter_response is not None
        ),
        "deepseek": (
            DEEPSEEK_AVAILABLE
            and get_deepseek_response is not None
        ),
        "qwen": QWEN_AVAILABLE and get_qwen_response is not None,
        "image_generation": (
            IMAGE_GENERATION_AVAILABLE
            and generate_image is not None
        ),
    }
    return bool(availability.get(model_id, False))


def get_model_admin_state(model_id: str) -> dict:
    document = ai_models_collection.find_one(
        {"model_id": model_id}
    )

    return {
        "enabled": (
            document.get("enabled", True)
            if document
            else True
        ),
        "updated_at": (
            document.get("updated_at")
            if document
            else None
        ),
        "updated_by": (
            document.get("updated_by")
            if document
            else None
        ),
    }


def is_model_enabled(model_id: str) -> bool:
    return bool(
        get_model_admin_state(model_id).get(
            "enabled",
            True,
        )
    )


def serialize_admin_model(model_id: str) -> dict:
    config = AI_MODEL_REGISTRY[model_id]
    state = get_model_admin_state(model_id)
    runtime_available = get_model_runtime_available(model_id)

    updated_at = state.get("updated_at")
    if isinstance(updated_at, datetime):
        updated_at = updated_at.isoformat()

    result = {
        "id": model_id,
        "name": config["name"],
        "provider": config["provider"],
        "model": config["model"],
        "type": config["type"],
        "enabled": bool(state.get("enabled", True)),
        "available": runtime_available,
        "status": (
            "disabled"
            if not state.get("enabled", True)
            else (
                "online"
                if runtime_available
                else "offline"
            )
        ),
        "updated_at": updated_at,
        "updated_by": state.get("updated_by"),
    }

    if (
        model_id == "image_generation"
        and IMAGE_GENERATION_AVAILABLE
        and get_image_generation_status is not None
    ):
        try:
            image_status = get_image_generation_status()
            result["service"] = image_status

            if isinstance(image_status, dict):
                if image_status.get("model"):
                    result["model"] = image_status["model"]
                if image_status.get("provider"):
                    result["provider"] = image_status["provider"]
                if "available" in image_status:
                    result["available"] = bool(
                        image_status["available"]
                    )

                if not result["enabled"]:
                    result["status"] = "disabled"
                else:
                    result["status"] = (
                        "online"
                        if result["available"]
                        else "offline"
                    )
        except Exception as error:
            result["service"] = {
                "available": False,
                "error": str(error),
            }

    return result


def require_known_admin_model(model_id: str) -> str:
    normalized = str(model_id or "").strip().lower()

    if normalized not in AI_MODEL_REGISTRY:
        raise HTTPException(
            status_code=404,
            detail="AI model was not found.",
        )

    return normalized


@app.get("/admin/models")
async def admin_get_models(
    admin_user: dict = Depends(get_admin_user),
):
    models = [
        serialize_admin_model(model_id)
        for model_id in AI_MODEL_REGISTRY
    ]

    return {
        "status": "success",
        "models": models,
        "total": len(models),
        "enabled": sum(
            1 for model in models
            if model["enabled"]
        ),
        "online": sum(
            1 for model in models
            if model["status"] == "online"
        ),
        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),
    }


@app.get("/admin/models/{model_id}")
async def admin_get_model(
    model_id: str,
    admin_user: dict = Depends(get_admin_user),
):
    model_id = require_known_admin_model(model_id)

    return {
        "status": "success",
        "model": serialize_admin_model(model_id),
    }


@app.patch("/admin/models/{model_id}/status")
async def admin_update_model_status(
    model_id: str,
    request: AdminModelStatusUpdate,
    admin_user: dict = Depends(get_admin_user),
):
    model_id = require_known_admin_model(model_id)
    now = datetime.now(timezone.utc)

    ai_models_collection.update_one(
        {"model_id": model_id},
        {
            "$set": {
                "model_id": model_id,
                "enabled": request.enabled,
                "updated_at": now,
                "updated_by": str(
                    admin_user.get("_id", "")
                ),
            },
            "$setOnInsert": {
                "created_at": now,
            },
        },
        upsert=True,
    )

    try:
        admin_logs_collection.insert_one(
            {
                "action": "ai_model_status_changed",
                "admin_id": str(
                    admin_user.get("_id", "")
                ),
                "admin_email": admin_user.get(
                    "email",
                    "",
                ),
                "model_id": model_id,
                "enabled": request.enabled,
                "created_at": now,
            }
        )
    except Exception as error:
        print("Admin model log error:", error)

    return {
        "status": "success",
        "message": (
            f"{AI_MODEL_REGISTRY[model_id]['name']} "
            + (
                "enabled successfully."
                if request.enabled
                else "disabled successfully."
            )
        ),
        "model": serialize_admin_model(model_id),
    }


@app.post("/admin/models/{model_id}/test")
async def admin_test_model(
    model_id: str,
    admin_user: dict = Depends(get_admin_user),
):
    model_id = require_known_admin_model(model_id)
    model = serialize_admin_model(model_id)

    if not model["enabled"]:
        raise HTTPException(
            status_code=409,
            detail=(
                f"{model['name']} is disabled. "
                "Enable it before testing."
            ),
        )

    if not model["available"]:
        raise HTTPException(
            status_code=503,
            detail=(
                f"{model['name']} service is unavailable."
            ),
        )

    started = time.perf_counter()

    try:
        if model_id == "image_generation":
            # Avoid generating a paid/remote image merely for a health test.
            # The image service's own status function validates its setup.
            service_status = (
                get_image_generation_status()
                if get_image_generation_status is not None
                else {"available": False}
            )

            if not service_status.get("available", False):
                raise RuntimeError(
                    service_status.get(
                        "error",
                        "Image generation service is unavailable.",
                    )
                )

            elapsed = round(
                time.perf_counter() - started,
                3,
            )

            test_result = {
                "message": "Image generation service configuration is ready.",
                "service": service_status,
            }

        else:
            response = call_ai_model(
                model_id,
                "Reply with exactly: OK",
                check_admin_state=False,
            )

            elapsed = round(
                time.perf_counter() - started,
                3,
            )

            response_text = str(response or "").strip()

            if not response_text:
                raise RuntimeError(
                    "Model returned an empty response."
                )

            test_result = {
                "message": "Live model test completed.",
                "response": response_text[:500],
            }

        now = datetime.now(timezone.utc)

        ai_models_collection.update_one(
            {"model_id": model_id},
            {
                "$set": {
                    "last_test_status": "success",
                    "last_test_at": now,
                    "last_response_time": elapsed,
                    "last_test_error": None,
                },
                "$setOnInsert": {
                    "model_id": model_id,
                    "enabled": True,
                    "created_at": now,
                },
            },
            upsert=True,
        )

        return {
            "status": "success",
            "model_id": model_id,
            "name": model["name"],
            "available": True,
            "response_time": elapsed,
            "test": test_result,
        }

    except HTTPException:
        raise

    except Exception as error:
        elapsed = round(
            time.perf_counter() - started,
            3,
        )
        now = datetime.now(timezone.utc)

        ai_models_collection.update_one(
            {"model_id": model_id},
            {
                "$set": {
                    "last_test_status": "error",
                    "last_test_at": now,
                    "last_response_time": elapsed,
                    "last_test_error": str(error),
                },
                "$setOnInsert": {
                    "model_id": model_id,
                    "enabled": True,
                    "created_at": now,
                },
            },
            upsert=True,
        )

        raise HTTPException(
            status_code=502,
            detail=(
                f"{model['name']} test failed: {error}"
            ),
        )


# ============================================================
# CALL AI MODEL
# ============================================================

def call_ai_model(
    model_id: str,
    prompt: str,
    check_admin_state: bool = True,
):

    model_id = (
        model_id
        .lower()
        .strip()
    )

    # Admin model control applies to normal application requests.
    # The admin test endpoint bypasses only this guard after it has
    # already verified that the model is enabled.
    if (
        check_admin_state
        and model_id in AI_MODEL_REGISTRY
        and not is_model_enabled(model_id)
    ):
        raise RuntimeError(
            f"{AI_MODEL_REGISTRY[model_id]['name']} "
            "is disabled by the administrator."
        )

    # ========================================================
    # GEMINI
    # ========================================================

    if model_id == "gemini":

        if not GEMINI_AVAILABLE:
            raise RuntimeError(
                "Gemini service "
                "is not configured."
            )

        return (
            get_gemini_response(
                prompt
            )
        )

    # ========================================================
    # OPENROUTER
    # ========================================================

    if model_id in {
        "openrouter",
        "openrouter free model",
    }:

        if not OPENROUTER_AVAILABLE:
            raise RuntimeError(
                "OpenRouter service "
                "is not configured."
            )

        return (
            get_openrouter_response(
                prompt
            )
        )

    # ========================================================
    # DEEPSEEK
    # ========================================================

    if model_id == "deepseek":

        if not DEEPSEEK_AVAILABLE:
            raise RuntimeError(
                "DeepSeek service "
                "is not configured."
            )

        return (
            get_deepseek_response(
                prompt
            )
        )

    # ========================================================
    # QWEN
    # ========================================================

    if model_id == "qwen":

        if not QWEN_AVAILABLE:
            raise RuntimeError(
                "Qwen service "
                "is not configured."
            )

        return (
            get_qwen_response(
                prompt
            )
        )

    raise ValueError(
        f"Unsupported model: "
        f"{model_id}"
    )


# ============================================================
# RUN TEXT MODEL
# ============================================================

def run_model(
    model_id: str,
    model_name: str,
    prompt: str,
):

    start = (
        time.perf_counter()
    )

    try:

        response = (
            call_ai_model(
                model_id,
                prompt,
            )
        )

        elapsed = round(
            time.perf_counter()
            - start,
            3,
        )

        if not response:
            raise RuntimeError(
                "Model returned "
                "an empty response."
            )

        response_text = str(
            response
        ).strip()

        if not response_text:
            raise RuntimeError(
                "Model returned "
                "an empty response."
            )

        return {
            "model": model_name,
            "model_id": model_id,
            "status": "success",
            "response": response_text,
            "response_time": elapsed,
            "word_count": len(
                response_text.split()
            ),
            "error": None,
            "fallback_used": False,
            "actual_model": model_id,
            "primary_error": None,
        }

    except Exception as error:

        elapsed = round(
            time.perf_counter()
            - start,
            3,
        )

        error_message = str(
            error
        )

        # ====================================================
        # TEMPORARY ERROR -> FALLBACK
        # ====================================================

        if is_temporary_error(
            error
        ):

            print(
                f"{model_name} temporary error. "
                "Trying fallback model..."
            )

            fallback_result = (
                get_fallback_response(
                    prompt=prompt,
                    original_model_id=model_id,
                    original_model_name=model_name,
                    original_error=error,
                )
            )

            return (
                fallback_result
            )

        status = "error"

        if "429" in error_message:
            status = (
                "rate_limited"
            )

        return {
            "model": model_name,
            "model_id": model_id,
            "status": status,
            "response": None,
            "response_time": elapsed,
            "word_count": 0,
            "error": error_message,
            "fallback_used": False,
            "actual_model": None,
            "primary_error": error_message,
        }


# ============================================================
# RESPONSE EVALUATION
# PROMPT-AWARE WEIGHTED LOCAL EVALUATION
# Relevance 30% | Completeness 25% | Clarity 20%
# Structure 15% | Conciseness 10%
# ============================================================

EVALUATION_WEIGHTS = {
    "relevance": 0.30,
    "completeness": 0.25,
    "clarity": 0.20,
    "structure": 0.15,
    "conciseness": 0.10,
}

EVALUATION_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do",
    "for", "from", "give", "how", "i", "in", "is", "it", "me", "of",
    "on", "or", "please", "the", "this", "to", "use", "using", "was",
    "what", "when", "where", "which", "who", "why", "with", "write",
    "you", "your",
}


def clamp_score(value):
    return round(max(0.0, min(10.0, float(value))), 2)


def evaluation_tokens(text):
    import re
    return [
        token
        for token in re.findall(r"[A-Za-z0-9_+#.-]+", (text or "").lower())
        if len(token) > 1 and token not in EVALUATION_STOP_WORDS
    ]


def split_sentences(text):
    import re
    return [
        item.strip()
        for item in re.split(r"(?<=[.!?])\s+|\n+", (text or "").strip())
        if item.strip()
    ]


def calculate_scores(prompt: str, response_text: str):
    """Return prompt-aware response quality scores on a 0-10 scale."""

    prompt = (prompt or "").strip()
    response_text = (response_text or "").strip()

    if not response_text:
        return {
            "relevance_score": 0.0,
            "completeness_score": 0.0,
            "clarity_score": 0.0,
            "structure_score": 0.0,
            "conciseness_score": 0.0,
            "overall_score": 0.0,
            "weights": EVALUATION_WEIGHTS.copy(),
        }

    words = response_text.split()
    word_count = len(words)
    sentences = split_sentences(response_text)
    sentence_count = max(len(sentences), 1)

    # Relevance: prompt keyword coverage.
    prompt_tokens = set(evaluation_tokens(prompt))
    response_tokens = set(evaluation_tokens(response_text))

    if prompt_tokens:
        matches = prompt_tokens & response_tokens
        coverage = len(matches) / max(len(prompt_tokens), 1)
        relevance_score = 4.0 + (6.0 * coverage)
        if not matches:
            relevance_score = 2.5
    else:
        relevance_score = 7.0

    relevance_score = clamp_score(relevance_score)

    # Completeness: development + sentence coverage + prompt coverage.
    if word_count < 8:
        development = 2.5
    elif word_count < 20:
        development = 5.0
    elif word_count < 40:
        development = 7.0
    elif word_count < 80:
        development = 8.5
    else:
        development = 9.5

    sentence_factor = min(10.0, 4.0 + sentence_count * 1.1)

    if prompt_tokens:
        prompt_coverage = len(prompt_tokens & response_tokens) / max(
            len(prompt_tokens), 1
        )
        coverage_factor = 4.0 + 6.0 * prompt_coverage
    else:
        coverage_factor = 7.0

    completeness_score = clamp_score(
        development * 0.45
        + sentence_factor * 0.25
        + coverage_factor * 0.30
    )

    # Clarity: readable sentence and word lengths.
    average_sentence_length = word_count / sentence_count
    cleaned_lengths = [
        len("".join(char for char in word if char.isalnum()))
        for word in words
    ]
    average_word_length = sum(cleaned_lengths) / max(word_count, 1)

    if 8 <= average_sentence_length <= 24:
        sentence_clarity = 10.0
    elif 5 <= average_sentence_length <= 32:
        sentence_clarity = 8.5
    elif average_sentence_length <= 40:
        sentence_clarity = 7.0
    else:
        sentence_clarity = 5.5

    if average_word_length <= 6.0:
        word_clarity = 9.5
    elif average_word_length <= 7.5:
        word_clarity = 8.5
    elif average_word_length <= 9.0:
        word_clarity = 7.0
    else:
        word_clarity = 5.5

    clarity_score = clamp_score(
        sentence_clarity * 0.65 + word_clarity * 0.35
    )

    # Structure: paragraphs, lists, headings, punctuation.
    import re
    structure_score = 5.0
    if "\n" in response_text:
        structure_score += 1.0
    if re.search(r"(?m)^\s*[-*•]\s+", response_text):
        structure_score += 1.2
    if re.search(r"(?m)^\s*\d+[.)]\s+", response_text):
        structure_score += 1.2
    if re.search(r"(?m)^\s*#{1,6}\s+", response_text):
        structure_score += 1.0
    if ":" in response_text:
        structure_score += 0.5
    if sentence_count >= 3:
        structure_score += 0.6
    structure_score = clamp_score(structure_score)

    # Conciseness: useful detail without excessive verbosity/repetition.
    if word_count < 5:
        conciseness_score = 3.0
    elif word_count < 15:
        conciseness_score = 6.5
    elif word_count <= 180:
        conciseness_score = 10.0
    elif word_count <= 300:
        conciseness_score = 9.0
    elif word_count <= 500:
        conciseness_score = 7.5
    elif word_count <= 800:
        conciseness_score = 6.0
    else:
        conciseness_score = 4.5

    normalized = [
        " ".join(evaluation_tokens(sentence))
        for sentence in sentences
        if evaluation_tokens(sentence)
    ]
    if normalized:
        unique_ratio = len(set(normalized)) / len(normalized)
        if unique_ratio < 0.70:
            conciseness_score -= 1.5
        elif unique_ratio < 0.85:
            conciseness_score -= 0.75

    conciseness_score = clamp_score(conciseness_score)

    overall_score = clamp_score(
        relevance_score * EVALUATION_WEIGHTS["relevance"]
        + completeness_score * EVALUATION_WEIGHTS["completeness"]
        + clarity_score * EVALUATION_WEIGHTS["clarity"]
        + structure_score * EVALUATION_WEIGHTS["structure"]
        + conciseness_score * EVALUATION_WEIGHTS["conciseness"]
    )

    return {
        "relevance_score": relevance_score,
        "completeness_score": completeness_score,
        "clarity_score": clarity_score,
        "structure_score": structure_score,
        "conciseness_score": conciseness_score,
        "overall_score": overall_score,
        "weights": EVALUATION_WEIGHTS.copy(),
    }


# ============================================================
# COMPARE
# ============================================================

@app.post("/compare")
async def compare_models(
    request: CompareRequest,

    current_user: dict = Depends(
        get_current_user
    ),
):

    prompt = (
        request.prompt.strip()
    )

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail=(
                "Prompt cannot be empty"
            ),
        )

    user_id = (
        get_user_id(
            current_user
        )
    )

    # ========================================================
    # FILE / DOCUMENT PREPARATION
    # ========================================================

    ai_prompt, attachment_info = (
        prepare_prompt_with_attachment(
            prompt,
            request.file_id,
            user_id,
        )
    )

    web_search_info = {
        "enabled": bool(request.web_search),
        "status": "disabled",
        "provider": None,
        "query": None,
        "result_count": 0,
        "search_time": 0,
        "results": [],
        "error": None,
    }

    # Web search applies to text/document comparison.
    # Image comparison continues to use the vision pipeline.
    if request.web_search and not (
        attachment_info
        and attachment_info.get("type") == "image"
    ):
        if (
            WEB_SEARCH_AVAILABLE
            and prepare_prompt_with_web_search is not None
        ):
            ai_prompt, web_search_info = prepare_prompt_with_web_search(
                ai_prompt,
                enabled=True,
            )
        else:
            web_search_info["status"] = "unavailable"
            web_search_info["error"] = (
                "Web search service is unavailable."
            )

    results = []

    # ========================================================
    # IMAGE
    # ========================================================

    if (
        attachment_info
        and
        attachment_info[
            "type"
        ] == "image"
    ):

        print(
            "Starting multi-AI "
            "image comparison..."
        )

        results = (
            run_vision_comparison(
                prompt,
                attachment_info[
                    "path"
                ],
            )
        )

        models_requested = 2

    # ========================================================
    # TEXT / DOCUMENT
    # ========================================================

    else:

        model_config = [
            (
                "gemini",
                "Gemini",
            ),
            (
                "openrouter",
                "OpenRouter Free Model",
            ),
            (
                "deepseek",
                "DeepSeek",
            ),
            (
                "qwen",
                "Qwen",
            ),
        ]

        models_requested = (
            len(
                model_config
            )
        )

        # ====================================================
        # RUN TEXT MODELS IN PARALLEL
        # ====================================================

        max_workers = min(
            4,
            len(model_config),
        )

        ordered_results = {
            model_id: None
            for model_id, _ in model_config
        }

        with ThreadPoolExecutor(
            max_workers=max_workers
        ) as executor:

            future_to_model = {
                executor.submit(
                    run_model,
                    model_id,
                    model_name,
                    ai_prompt,
                ): (
                    model_id,
                    model_name,
                )
                for (
                    model_id,
                    model_name,
                ) in model_config
            }

            for future in as_completed(
                future_to_model
            ):

                (
                    model_id,
                    model_name,
                ) = future_to_model[
                    future
                ]

                try:
                    result = future.result()

                except Exception as error:
                    print(
                        f"{model_name} parallel "
                        f"execution error: {error}"
                    )

                    result = {
                        "model": model_name,
                        "model_id": model_id,
                        "status": "error",
                        "response": None,
                        "response_time": 0,
                        "word_count": 0,
                        "error": str(error),
                        "fallback_used": False,
                        "actual_model": None,
                        "primary_error": str(error),
                    }

                ordered_results[
                    model_id
                ] = result

        # Restore configured order. The evaluator will rank
        # successful responses afterward.
        results = [
            ordered_results[model_id]
            for (
                model_id,
                _
            ) in model_config
            if ordered_results.get(
                model_id
            ) is not None
        ]

    # ========================================================
    # EVALUATE
    # ========================================================

    successful = []

    for result in results:

        if (
            result.get(
                "status"
            )
            == "success"
            and
            result.get(
                "response"
            )
        ):

            scores = (
                calculate_scores(
                    prompt,
                    result[
                        "response"
                    ],
                )
            )

            result[
                "scores"
            ] = scores

            result[
                "overall_score"
            ] = scores[
                "overall_score"
            ]

            successful.append(
                result
            )

        else:

            result[
                "scores"
            ] = None

            result[
                "overall_score"
            ] = 0

    # ========================================================
    # RANK
    # ========================================================

    successful.sort(
        key=lambda item: (
            item[
                "overall_score"
            ]
        ),
        reverse=True,
    )

    for index, result in enumerate(
        successful,
        start=1,
    ):
        result[
            "rank"
        ] = index

    # ========================================================
    # BEST RESPONSE
    # ========================================================

    best_response = None

    if successful:

        winner = (
            successful[0]
        )

        best_response = {
            "result": "Winner",
            "model": winner[
                "model"
            ],
            "model_id": winner[
                "model_id"
            ],
            "response": winner[
                "response"
            ],
            "response_time": winner[
                "response_time"
            ],
            "word_count": winner[
                "word_count"
            ],
            "scores": winner[
                "scores"
            ],
            "overall_score": winner[
                "overall_score"
            ],
        }

        # ====================================================
        # TIE
        # ====================================================

        if len(
            successful
        ) > 1:

            top_score = (
                successful[0][
                    "overall_score"
                ]
            )

            tied = [
                item
                for item in successful
                if (
                    item[
                        "overall_score"
                    ]
                    == top_score
                )
            ]

            if len(
                tied
            ) > 1:

                best_response = {
                    "result": "Tie",
                    "models": [
                        item[
                            "model"
                        ]
                        for item in tied
                    ],
                    "overall_score": (
                        top_score
                    ),
                }

    # ========================================================
    # SUCCESS FIRST
    # ========================================================

    ranked_results = (
        successful
        +
        [
            item
            for item in results
            if (
                item.get(
                    "status"
                )
                != "success"
            )
        ]
    )

    # ========================================================
    # RESPONSE
    # ========================================================

    response_data = {
        "prompt": prompt,
        "interaction_type": (
            "comparison"
        ),
        "mode": request.mode,
        "attachment": attachment_info,
        "web_search": web_search_info,
        "sources": web_search_info.get("results", []),
        "models_requested": (
            models_requested
        ),
        "models_compared": len(
            successful
        ),
        "responses": ranked_results,
        "best_response": best_response,
        "evaluation_method": (
            "Prompt-Aware Weighted Local Evaluation"
        ),
    }

    # ========================================================
    # HISTORY
    # ========================================================

    history_document = {
        "user_id": user_id,
        **response_data,
        "created_at": (
            datetime.now(
                timezone.utc
            )
        ),
    }

    insert_result = (
        history_collection.insert_one(
            history_document
        )
    )

    response_data[
        "history_id"
    ] = str(
        insert_result.inserted_id
    )

    return response_data


# ============================================================
# SINGLE MODEL CHAT
# ============================================================

@app.post("/chat")
async def single_model_chat(
    request: ChatRequest,

    current_user: dict = Depends(
        get_current_user
    ),
):

    prompt = (
        request.prompt.strip()
    )

    requested_model = (
        request.model
        .lower()
        .strip()
    )

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail=(
                "Prompt cannot be empty"
            ),
        )

    allowed_models = {
        "auto": "Auto Select",
        "gemini": "Gemini",
        "openrouter": (
            "OpenRouter Free Model"
        ),
        "deepseek": "DeepSeek",
        "qwen": "Qwen",
    }

    if (
        requested_model
        not in allowed_models
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid model. Choose "
                "auto, gemini, openrouter, "
                "deepseek or qwen."
            ),
        )

    user_id = (
        get_user_id(
            current_user
        )
    )

    ai_prompt, attachment_info = (
        prepare_prompt_with_attachment(
            prompt,
            request.file_id,
            user_id,
        )
    )

    web_search_info = {
        "enabled": bool(request.web_search),
        "status": "disabled",
        "provider": None,
        "query": None,
        "result_count": 0,
        "search_time": 0,
        "results": [],
        "error": None,
    }

    if request.web_search and not (
        attachment_info
        and attachment_info.get("type") == "image"
    ):
        if (
            WEB_SEARCH_AVAILABLE
            and prepare_prompt_with_web_search is not None
        ):
            ai_prompt, web_search_info = prepare_prompt_with_web_search(
                ai_prompt,
                enabled=True,
            )
        else:
            web_search_info["status"] = "unavailable"
            web_search_info["error"] = (
                "Web search service is unavailable."
            )

    routing = None
    model = requested_model

    # ========================================================
    # AUTO SELECT
    # ========================================================

    if requested_model == "auto":

        attachment_type = (
            attachment_info.get(
                "type"
            )
            if attachment_info
            else None
        )

        routing_result = (
            select_model(
                prompt,
                attachment_type=(
                    attachment_type
                ),
            )
        )

        model = (
            routing_result[
                "selected_model"
            ]
        )

        if (
            model not in allowed_models
            or
            model == "auto"
        ):
            raise HTTPException(
                status_code=500,
                detail=(
                    "Smart Router selected "
                    "unsupported model: "
                    f"{model}"
                ),
            )

        routing = {
            "mode": "auto",
            "task": (
                routing_result.get(
                    "task",
                    "general",
                )
            ),
            "selected_model": model,
            "selected_model_name": (
                allowed_models[
                    model
                ]
            ),
            "priority": (
                routing_result.get(
                    "priority",
                    [],
                )
            ),
        }

    # ========================================================
    # IMAGE
    # ========================================================

    if (
        attachment_info
        and
        attachment_info[
            "type"
        ] == "image"
    ):

        result = (
            run_vision_model(
                prompt,
                attachment_info[
                    "path"
                ],
            )
        )

    # ========================================================
    # TEXT / DOCUMENT
    # ========================================================

    else:

        result = (
            run_model(
                model,
                allowed_models[
                    model
                ],
                ai_prompt,
            )
        )

    # ========================================================
    # RESPONSE
    # ========================================================

    response_data = {
        "web_search": web_search_info,
        "sources": web_search_info.get("results", []),
        "prompt": prompt,
        "interaction_type": "single",
        "requested_model": (
            requested_model
        ),
        "selected_model": model,
        "attachment": (
            attachment_info
        ),
        "routing": routing,
        "model": result[
            "model"
        ],
        "model_id": (
            result.get(
                "model_id",
                model,
            )
        ),
        "status": result[
            "status"
        ],
        "response": (
            result.get(
                "response"
            )
        ),
        "response_time": (
            result.get(
                "response_time"
            )
        ),
        "word_count": (
            result.get(
                "word_count",
                0,
            )
        ),
        "fallback_used": (
            result.get(
                "fallback_used",
                False,
            )
        ),
        "actual_model": (
            result.get(
                "actual_model"
            )
        ),
        "provider": (
            result.get(
                "provider"
            )
        ),
        "primary_error": (
            result.get(
                "primary_error"
            )
        ),
    }

    if result.get(
        "error"
    ):
        response_data[
            "error"
        ] = result[
            "error"
        ]

    # ========================================================
    # HISTORY
    # ========================================================

    history_document = {
        "user_id": user_id,
        **response_data,
        "created_at": (
            datetime.now(
                timezone.utc
            )
        ),
    }

    insert_result = (
        history_collection.insert_one(
            history_document
        )
    )

    response_data[
        "history_id"
    ] = str(
        insert_result.inserted_id
    )

    return response_data


# ============================================================
# HISTORY
# ============================================================

@app.get("/history")
async def get_history(
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    cursor = (
        history_collection
        .find(
            {
                "user_id": user_id,
            }
        )
        .sort(
            "created_at",
            -1,
        )
        .limit(
            50
        )
    )

    history = []

    for item in cursor:

        history.append(
            {
                "id": str(
                    item[
                        "_id"
                    ]
                ),
                "prompt": (
                    item.get(
                        "prompt",
                        "",
                    )
                ),
                "interaction_type": (
                    item.get(
                        "interaction_type",
                        "comparison",
                    )
                ),
                "selected_model": (
                    item.get(
                        "selected_model"
                    )
                ),
                "model": (
                    item.get(
                        "model"
                    )
                ),
                "attachment": (
                    item.get(
                        "attachment"
                    )
                ),
                "created_at": (
                    item.get(
                        "created_at"
                    )
                ),
            }
        )

    return {
        "count": len(
            history
        ),
        "history": history,
    }


# ============================================================
# GET HISTORY ITEM
# ============================================================

@app.get(
    "/history/{history_id}"
)
async def get_history_item(
    history_id: str,

    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    object_id = (
        create_object_id(
            history_id
        )
    )

    item = (
        history_collection.find_one(
            {
                "_id": object_id,
                "user_id": user_id,
            }
        )
    )

    if not item:
        raise HTTPException(
            status_code=404,
            detail=(
                "Conversation not found"
            ),
        )

    item[
        "id"
    ] = str(
        item[
            "_id"
        ]
    )

    del item[
        "_id"
    ]

    return item


# ============================================================
# DELETE HISTORY
# ============================================================

@app.delete(
    "/history/{history_id}"
)
async def delete_history(
    history_id: str,

    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    object_id = (
        create_object_id(
            history_id
        )
    )

    result = (
        history_collection.delete_one(
            {
                "_id": object_id,
                "user_id": user_id,
            }
        )
    )

    if (
        result.deleted_count
        == 0
    ):
        raise HTTPException(
            status_code=404,
            detail=(
                "Conversation not found"
            ),
        )

    return {
        "message": (
            "Conversation deleted successfully"
        )
    }


# ============================================================
# UPLOAD FILE
# ============================================================

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),

    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail=(
                "No file selected"
            ),
        )

    original_filename = (
        Path(
            file.filename
        ).name
    )

    extension = (
        Path(
            original_filename
        )
        .suffix
        .lower()
    )

    # ========================================================
    # EXTENSION
    # ========================================================

    if (
        extension
        not in ALLOWED_EXTENSIONS
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported file type. "
                "Allowed: PDF, TXT, DOCX, "
                "CSV, JSON, JPG, JPEG, "
                "PNG and WEBP."
            ),
        )

    # ========================================================
    # READ
    # ========================================================

    content = (
        await file.read()
    )

    if not content:
        raise HTTPException(
            status_code=400,
            detail=(
                "Uploaded file is empty"
            ),
        )

    # ========================================================
    # SIZE
    # ========================================================

    if (
        len(content)
        > MAX_FILE_SIZE
    ):
        raise HTTPException(
            status_code=413,
            detail=(
                "File exceeds the maximum "
                "10 MB upload limit."
            ),
        )

    # ========================================================
    # SAFE STORED NAME
    # ========================================================

    unique_filename = (
        f"{uuid.uuid4().hex}"
        f"{extension}"
    )

    file_path = (
        UPLOAD_DIR
        /
        unique_filename
    )

    # ========================================================
    # SAVE
    # ========================================================

    try:
        with open(
            file_path,
            "wb",
        ) as buffer:
            buffer.write(
                content
            )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to save uploaded "
                f"file: {error}"
            ),
        )

    file_type = (
        get_file_type(
            extension
        )
    )

    # ========================================================
    # DATABASE
    # ========================================================

    document = {
        "user_id": user_id,
        "original_filename": (
            original_filename
        ),
        "stored_filename": (
            unique_filename
        ),
        "content_type": (
            file.content_type
        ),
        "extension": extension,
        "file_type": file_type,
        "size": len(
            content
        ),
        "path": str(
            file_path
        ),
        "created_at": (
            datetime.now(
                timezone.utc
            )
        ),
    }

    result = (
        uploads_collection.insert_one(
            document
        )
    )

    return {
        "message": (
            "File uploaded successfully"
        ),
        "file": {
            "id": str(
                result.inserted_id
            ),
            "name": (
                original_filename
            ),
            "type": file_type,
            "content_type": (
                file.content_type
            ),
            "extension": extension,
            "size": len(
                content
            ),
            "formatted_size": (
                format_file_size(
                    len(
                        content
                    )
                )
            ),
        },
    }


# ============================================================
# GET UPLOADS
# ============================================================

@app.get("/uploads")
async def get_uploads(
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    cursor = (
        uploads_collection
        .find(
            {
                "user_id": user_id,
            }
        )
        .sort(
            "created_at",
            -1,
        )
    )

    files = []

    for item in cursor:

        size = (
            item.get(
                "size",
                0,
            )
        )

        files.append(
            {
                "id": str(
                    item[
                        "_id"
                    ]
                ),
                "name": (
                    item.get(
                        "original_filename",
                        "",
                    )
                ),
                "type": (
                    item.get(
                        "file_type",
                        "document",
                    )
                ),
                "content_type": (
                    item.get(
                        "content_type"
                    )
                ),
                "extension": (
                    item.get(
                        "extension"
                    )
                ),
                "size": size,
                "formatted_size": (
                    format_file_size(
                        size
                    )
                ),
                "created_at": (
                    item.get(
                        "created_at"
                    )
                ),
            }
        )

    return {
        "count": len(
            files
        ),
        "files": files,
    }


# ============================================================
# GET / DOWNLOAD UPLOAD
# ============================================================

@app.get(
    "/uploads/{file_id}"
)
async def get_uploaded_file(
    file_id: str,

    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    object_id = (
        create_object_id(
            file_id
        )
    )

    document = (
        uploads_collection.find_one(
            {
                "_id": object_id,
                "user_id": user_id,
            }
        )
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail=(
                "File not found"
            ),
        )

    file_path = Path(
        document[
            "path"
        ]
    )

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail=(
                "File metadata exists but "
                "the physical file was "
                "not found."
            ),
        )

    return FileResponse(
        path=str(
            file_path
        ),
        media_type=(
            document.get(
                "content_type"
            )
            or
            "application/octet-stream"
        ),
        filename=(
            document.get(
                "original_filename",
                file_path.name,
            )
        ),
    )


# ============================================================
# DELETE UPLOAD
# ============================================================

@app.delete(
    "/uploads/{file_id}"
)
async def delete_uploaded_file(
    file_id: str,

    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = (
        get_user_id(
            current_user
        )
    )

    object_id = (
        create_object_id(
            file_id
        )
    )

    document = (
        uploads_collection.find_one(
            {
                "_id": object_id,
                "user_id": user_id,
            }
        )
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail=(
                "File not found"
            ),
        )

    file_path = Path(
        document[
            "path"
        ]
    )

    try:
        if file_path.exists():
            file_path.unlink()

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to delete file: "
                f"{error}"
            ),
        )

    uploads_collection.delete_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )

    return {
        "message": (
            "File deleted successfully"
        )
    }



# ============================================================
# GENERATE IMAGE + SAVE USER HISTORY
# ============================================================

@app.post("/generate-image")
async def generate_image_endpoint(
    request: ImageGenerationRequest,
    current_user: dict = Depends(get_current_user),
):
    prompt = request.prompt.strip()

    if not prompt:
        raise HTTPException(
            status_code=400,
            detail="Prompt cannot be empty",
        )

    style = (request.style or "realistic").strip()
    aspect_ratio = (request.aspect_ratio or "1:1").strip()

    allowed_aspect_ratios = {
        "1:1",
        "16:9",
        "9:16",
        "4:3",
        "3:4",
    }

    if aspect_ratio not in allowed_aspect_ratios:
        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid aspect ratio. Choose "
                "1:1, 16:9, 9:16, 4:3 or 3:4."
            ),
        )

    if (
        not IMAGE_GENERATION_AVAILABLE
        or generate_image is None
    ):
        raise HTTPException(
            status_code=503,
            detail=(
                "Image generation service is not configured."
            ),
        )

    user_id = get_user_id(current_user)
    started_at = time.perf_counter()

    try:
        result = generate_image(
            prompt=prompt,
            style=style,
            aspect_ratio=aspect_ratio,
        )
    except Exception as error:
        print("Image generation error:", error)
        message = str(error)
        status_code = 500

        if "429" in message:
            status_code = 429
        elif "401" in message or "403" in message:
            status_code = 502

        raise HTTPException(
            status_code=status_code,
            detail=message,
        )

    elapsed = round(
        time.perf_counter() - started_at,
        3,
    )

    if not isinstance(result, dict):
        raise HTTPException(
            status_code=502,
            detail=(
                "Image generation service returned "
                "an invalid response."
            ),
        )

    raw_image_url = (
        result.get("image_url")
        or result.get("url")
    )

    image_data = (
        result.get("image")
        or result.get("image_data")
        or result.get("base64")
    )

    if not raw_image_url and not image_data:
        raise HTTPException(
            status_code=502,
            detail=(
                "Image generation service did not "
                "return an image."
            ),
        )

    # Prefer saving returned base64/data URL as a real image file.
    source_value = image_data or raw_image_url
    stored_image_url = None

    if (
        isinstance(source_value, str)
        and (
            source_value.startswith("data:")
            or (
                not source_value.startswith("http://")
                and not source_value.startswith("https://")
                and not source_value.startswith("/")
            )
        )
    ):
        try:
            stored_image_url = save_generated_image_file(
                source_value
            )
        except Exception as error:
            print("Generated image storage error:", error)
            raise HTTPException(
                status_code=500,
                detail=(
                    "Image was generated, but could not "
                    "be saved to image history."
                ),
            )

    elif isinstance(raw_image_url, str):
        stored_image_url = raw_image_url

    if not stored_image_url:
        raise HTTPException(
            status_code=500,
            detail="Generated image could not be stored.",
        )

    generation_time = (
        result.get("generation_time")
        or elapsed
    )

    history_document = {
        "user_id": user_id,
        "prompt": prompt,
        "style": style,
        "aspect_ratio": aspect_ratio,
        "image_url": stored_image_url,
        "provider": result.get("provider"),
        "model": result.get("model"),
        "generation_time": generation_time,
        "width": result.get("width"),
        "height": result.get("height"),
        "created_at": datetime.now(timezone.utc),
    }

    try:
        insert_result = image_history_collection.insert_one(
            history_document
        )
    except Exception as error:
        delete_generated_image_file(stored_image_url)
        print("Image history database error:", error)

        raise HTTPException(
            status_code=500,
            detail=(
                "Image was generated, but its history "
                "could not be saved."
            ),
        )

    history_id = str(insert_result.inserted_id)

    return {
        "status": "success",
        "id": history_id,
        "history_id": history_id,
        "prompt": prompt,
        "style": style,
        "aspect_ratio": aspect_ratio,
        "image_url": stored_image_url,

        # Retained for compatibility with your current ImageCreator.
        "image": image_data,

        "provider": result.get("provider"),
        "model": result.get("model"),
        "generation_time": generation_time,
        "width": result.get("width"),
        "height": result.get("height"),
        "created_at": history_document[
            "created_at"
        ].isoformat(),
    }


# ============================================================
# GET IMAGE HISTORY
# AUTHENTICATED USER ONLY
# ============================================================

@app.get("/image-history")
async def get_image_history_endpoint(
    limit: int = 50,
    skip: int = 0,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)

    limit = max(1, min(int(limit), 100))
    skip = max(0, int(skip))

    query = {
        "user_id": user_id
    }

    cursor = (
        image_history_collection
        .find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    images = [
        serialize_image_history(document)
        for document in cursor
    ]

    total = image_history_collection.count_documents(
        query
    )

    return {
        "status": "success",
        "total": total,
        "skip": skip,
        "limit": limit,
        "images": images,
    }


# ============================================================
# GET ONE GENERATED IMAGE
# AUTHENTICATED USER ONLY
# ============================================================

@app.get("/image-history/{image_id}")
async def get_image_history_item(
    image_id: str,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    object_id = create_object_id(image_id)

    document = image_history_collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Generated image not found",
        )

    return {
        "status": "success",
        "image": serialize_image_history(document),
    }


# ============================================================
# DELETE GENERATED IMAGE
# AUTHENTICATED USER ONLY
# ============================================================

@app.delete("/image-history/{image_id}")
async def delete_image_history_item(
    image_id: str,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    object_id = create_object_id(image_id)

    document = image_history_collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Generated image not found",
        )

    result = image_history_collection.delete_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )

    if result.deleted_count != 1:
        raise HTTPException(
            status_code=500,
            detail=(
                "Generated image could not be deleted"
            ),
        )

    delete_generated_image_file(
        document.get("image_url", "")
    )

    return {
        "status": "success",
        "message": (
            "Generated image deleted successfully"
        ),
        "id": image_id,
    }

# ============================================================
# ADMIN ROUTER
# Register backend/admin.py routes after all main routes.
# ============================================================

app.include_router(admin_router)
