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
#   2. Multi-AI Comparison
#   3. Best Response Selection
#   4. Individual AI Chat
#   5. Conversation History
#   6. File / Image Upload
# ============================================================

import os
import time
import uuid
import json
from datetime import datetime, timezone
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

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pypdf import PdfReader
from docx import Document

# ============================================================
# LOAD ENVIRONMENT VARIABLES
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
# DATABASE
# ============================================================

from database import db


# ============================================================
# AI SERVICES
# ============================================================

# Gemini
try:
    from services.gemini_service import get_gemini_response

    GEMINI_AVAILABLE = True

except Exception as e:
    print("Gemini import error:", e)

    GEMINI_AVAILABLE = False

    get_gemini_response = None


# OpenRouter
try:
    from services.openrouter_service import get_openrouter_response

    OPENROUTER_AVAILABLE = True

except Exception as e:
    print("OpenRouter import error:", e)

    OPENROUTER_AVAILABLE = False

    get_openrouter_response = None


# DeepSeek
try:
    from services.deepseek_service import get_deepseek_response

    DEEPSEEK_AVAILABLE = True

except Exception as e:
    print("DeepSeek import error:", e)

    DEEPSEEK_AVAILABLE = False

    get_deepseek_response = None


# Qwen
try:
    from services.qwen_service import get_qwen_response

    QWEN_AVAILABLE = True

except Exception as e:
    print("Qwen import error:", e)

    QWEN_AVAILABLE = False

    get_qwen_response = None


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="Multi AI Response Comparator",
    description=(
        "MCA Project - Compare responses from multiple AI models "
        "and automatically select the best response."
    ),
    version="3.0.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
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

app.include_router(auth_router)


# ============================================================
# DATABASE COLLECTIONS
# ============================================================

history_collection = db["history"]

uploads_collection = db["uploads"]


# ============================================================
# UPLOAD CONFIGURATION
# ============================================================

UPLOAD_DIR = Path("uploads")

UPLOAD_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


# 10 MB
MAX_FILE_SIZE = 10 * 1024 * 1024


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

from pydantic import BaseModel, Field


class CompareRequest(BaseModel):

    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
    )

    mode: Optional[str] = "Fast Compare"

    file_id: Optional[str] = None


class ChatRequest(BaseModel):

    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
    )

    model: str

    file_id: Optional[str] = None


# ============================================================
# HELPER - USER ID
# ============================================================

def get_user_id(current_user: dict) -> str:

    user_id = (
        current_user.get("id")
        or current_user.get("_id")
        or current_user.get("sub")
    )

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Unable to identify authenticated user",
        )

    return str(user_id)


# ============================================================
# HELPER - OBJECT ID
# ============================================================

def create_object_id(value: str):

    try:
        return ObjectId(value)

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid ID",
        )


# ============================================================
# HELPER - FILE TYPE
# ============================================================

def get_file_type(extension: str) -> str:

    extension = extension.lower()

    if extension in ALLOWED_IMAGE_EXTENSIONS:
        return "image"

    if extension in ALLOWED_DOCUMENT_EXTENSIONS:
        return "document"

    return "unknown"


# ============================================================
# HELPER - FILE SIZE
# ============================================================

def format_file_size(size: int) -> str:

    if size < 1024:
        return f"{size} B"

    if size < 1024 * 1024:
        return f"{size / 1024:.2f} KB"

    return f"{size / (1024 * 1024):.2f} MB"


# ============================================================
# ATTACHMENT PROCESSING
# ============================================================

MAX_EXTRACTED_TEXT = 30000


def get_user_upload(file_id: str, user_id: str):
    object_id = create_object_id(file_id)

    document = uploads_collection.find_one({
        "_id": object_id,
        "user_id": user_id,
    })

    if not document:
        raise HTTPException(status_code=404, detail="Uploaded file not found")

    file_path = Path(document.get("path", ""))

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Uploaded file metadata exists, but the physical file was not found.",
        )

    return document, file_path


def extract_document_text(file_path: Path, extension: str) -> str:
    extension = extension.lower()

    try:
        if extension in {".txt", ".csv"}:
            text = file_path.read_text(encoding="utf-8", errors="replace")

        elif extension == ".json":
            with open(file_path, "r", encoding="utf-8", errors="replace") as file:
                data = json.load(file)
            text = json.dumps(data, indent=2, ensure_ascii=False)

        elif extension == ".pdf":
            reader = PdfReader(str(file_path))
            pages = []
            for page_number, page in enumerate(reader.pages, start=1):
                page_text = page.extract_text() or ""
                if page_text.strip():
                    pages.append(f"--- Page {page_number} ---\n{page_text}")
            text = "\n\n".join(pages)

        elif extension == ".docx":
            document = Document(str(file_path))
            parts = [p.text.strip() for p in document.paragraphs if p.text.strip()]

            for table in document.tables:
                for row in table.rows:
                    values = [cell.text.strip() for cell in row.cells]
                    if any(values):
                        parts.append(" | ".join(values))

            text = "\n".join(parts)

        else:
            raise HTTPException(
                status_code=400,
                detail="Text extraction is not supported for this attachment type.",
            )

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to read attachment: {error}",
        )

    text = text.strip()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="No readable text was found in the uploaded document.",
        )

    if len(text) > MAX_EXTRACTED_TEXT:
        text = text[:MAX_EXTRACTED_TEXT] + "\n\n[Document truncated because it is too long.]"

    return text


def prepare_prompt_with_attachment(
    prompt: str,
    file_id: Optional[str],
    user_id: str,
):
    if not file_id:
        return prompt, None

    document, file_path = get_user_upload(file_id, user_id)

    extension = document.get("extension", "").lower()
    file_type = document.get("file_type", "document")
    filename = document.get("original_filename", file_path.name)

    attachment_info = {
        "id": file_id,
        "name": filename,
        "type": file_type,
        "extension": extension,
    }

    if file_type == "image":
        attachment_info["path"] = str(file_path)
        return prompt, attachment_info

    extracted_text = extract_document_text(file_path, extension)

    ai_prompt = f"""The user attached a document.

File name:
{filename}

User request:
{prompt}

DOCUMENT CONTENT
----------------
{extracted_text}
----------------

Answer the user's request using the attached document content.
Do not claim that no file was provided.
""".strip()

    return ai_prompt, attachment_info


def image_not_enabled_result(model_id: str, model_name: str):
    return {
        "model": model_name,
        "model_id": model_id,
        "status": "error",
        "response": None,
        "response_time": 0,
        "word_count": 0,
        "error": "Image understanding is not enabled for this model yet.",
    }


# ============================================================
# ROOT
# ============================================================

@app.get("/")
async def root():

    database_status = "MongoDB connected"

    try:
        db.command("ping")

    except Exception:
        database_status = "MongoDB disconnected"

    return {
        "application": "Multi AI Response Comparator",
        "version": "3.0.0",
        "status": "running",
        "database": database_status,
        "models": [
            "Gemini",
            "OpenRouter Free Model",
            "DeepSeek",
            "Qwen",
        ],
        "features": [
            "Authentication",
            "Multi AI Comparison",
            "Best Answer Selection",
            "Individual AI Chat",
            "Conversation History",
            "File Upload",
        ],
    }


# ============================================================
# HEALTH
# ============================================================

@app.get("/health")
async def health():

    mongo = False

    try:
        db.command("ping")

        mongo = True

    except Exception:
        mongo = False

    return {
        "status": "healthy",
        "mongodb": mongo,
        "gemini": GEMINI_AVAILABLE,
        "openrouter": OPENROUTER_AVAILABLE,
        "deepseek": DEEPSEEK_AVAILABLE,
        "qwen": QWEN_AVAILABLE,
    }


# ============================================================
# CALL AI MODEL
# ============================================================

def call_ai_model(
    model_id: str,
    prompt: str,
):

    model_id = model_id.lower().strip()

    # --------------------------------------------------------
    # GEMINI
    # --------------------------------------------------------

    if model_id == "gemini":

        if not GEMINI_AVAILABLE:
            raise RuntimeError(
                "Gemini service is not configured."
            )

        return get_gemini_response(prompt)


    # --------------------------------------------------------
    # OPENROUTER
    # --------------------------------------------------------

    if model_id in {
        "openrouter",
        "openrouter free model",
    }:

        if not OPENROUTER_AVAILABLE:
            raise RuntimeError(
                "OpenRouter service is not configured."
            )

        return get_openrouter_response(prompt)


    # --------------------------------------------------------
    # DEEPSEEK
    # --------------------------------------------------------

    if model_id == "deepseek":

        if not DEEPSEEK_AVAILABLE:
            raise RuntimeError(
                "DeepSeek service is not configured."
            )

        return get_deepseek_response(prompt)


    # --------------------------------------------------------
    # QWEN
    # --------------------------------------------------------

    if model_id == "qwen":

        if not QWEN_AVAILABLE:
            raise RuntimeError(
                "Qwen service is not configured."
            )

        return get_qwen_response(prompt)


    raise ValueError(
        f"Unsupported model: {model_id}"
    )


# ============================================================
# RUN ONE MODEL SAFELY
# ============================================================

def run_model(
    model_id: str,
    model_name: str,
    prompt: str,
):

    start = time.perf_counter()

    try:

        response = call_ai_model(
            model_id,
            prompt,
        )

        elapsed = round(
            time.perf_counter() - start,
            3,
        )

        if not response:

            raise RuntimeError(
                "Model returned an empty response."
            )

        response = str(response).strip()

        return {
            "model": model_name,
            "model_id": model_id,
            "status": "success",
            "response": response,
            "response_time": elapsed,
            "word_count": len(
                response.split()
            ),
        }

    except Exception as e:

        elapsed = round(
            time.perf_counter() - start,
            3,
        )

        error_message = str(e)

        status = "error"

        if "429" in error_message:
            status = "rate_limited"

        return {
            "model": model_name,
            "model_id": model_id,
            "status": status,
            "response": None,
            "response_time": elapsed,
            "word_count": 0,
            "error": error_message,
        }


# ============================================================
# RESPONSE EVALUATION
# ============================================================

def calculate_scores(response_text: str):

    if not response_text:

        return {
            "length_score": 0,
            "structure_score": 0,
            "clarity_score": 0,
            "overall_score": 0,
        }

    words = response_text.split()

    word_count = len(words)


    # --------------------------------------------------------
    # LENGTH SCORE
    # --------------------------------------------------------

    if word_count >= 120:
        length_score = 10

    elif word_count >= 80:
        length_score = 9

    elif word_count >= 50:
        length_score = 8

    elif word_count >= 30:
        length_score = 7

    elif word_count >= 15:
        length_score = 6

    else:
        length_score = 5


    # --------------------------------------------------------
    # STRUCTURE SCORE
    # --------------------------------------------------------

    structure_points = 5

    structure_indicators = [
        "\n",
        "- ",
        "* ",
        "1.",
        "2.",
        ":",
    ]

    for indicator in structure_indicators:

        if indicator in response_text:

            structure_points += 0.6


    structure_score = min(
        10,
        round(structure_points, 2),
    )


    # --------------------------------------------------------
    # CLARITY SCORE
    # --------------------------------------------------------

    average_word_length = (
        sum(len(word) for word in words)
        / max(len(words), 1)
    )

    if average_word_length <= 6:
        clarity_score = 9

    elif average_word_length <= 8:
        clarity_score = 8

    else:
        clarity_score = 7


    # --------------------------------------------------------
    # OVERALL
    # --------------------------------------------------------

    overall = round(
        (
            length_score * 0.35
            + structure_score * 0.30
            + clarity_score * 0.35
        ),
        2,
    )

    return {
        "length_score": length_score,
        "structure_score": structure_score,
        "clarity_score": clarity_score,
        "overall_score": overall,
    }


# ============================================================
# COMPARE ALL AI MODELS
# ============================================================

@app.post("/compare")
async def compare_models(
    request: CompareRequest,
    current_user: dict = Depends(get_current_user),
):

    prompt = request.prompt.strip()

    if not prompt:

        raise HTTPException(
            status_code=400,
            detail="Prompt cannot be empty",
        )


    user_id = get_user_id(current_user)

    ai_prompt, attachment_info = prepare_prompt_with_attachment(
        prompt,
        request.file_id,
        user_id,
    )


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


    results = []


    # --------------------------------------------------------
    # RUN MODELS
    # --------------------------------------------------------

    for model_id, model_name in model_config:

        if attachment_info and attachment_info["type"] == "image":
            result = image_not_enabled_result(model_id, model_name)
        else:
            result = run_model(
                model_id,
                model_name,
                ai_prompt,
            )

        results.append(result)


    # --------------------------------------------------------
    # EVALUATE SUCCESSFUL RESPONSES
    # --------------------------------------------------------

    successful = []

    for result in results:

        if result["status"] == "success":

            scores = calculate_scores(
                result["response"]
            )

            result["scores"] = scores

            result["overall_score"] = (
                scores["overall_score"]
            )

            successful.append(result)

        else:

            result["scores"] = None

            result["overall_score"] = 0


    # --------------------------------------------------------
    # RANK RESPONSES
    # --------------------------------------------------------

    successful.sort(
        key=lambda item: item["overall_score"],
        reverse=True,
    )


    for index, result in enumerate(
        successful,
        start=1,
    ):

        result["rank"] = index


    # --------------------------------------------------------
    # BEST RESPONSE
    # --------------------------------------------------------

    best_response = None


    if successful:

        winner = successful[0]

        best_response = {
            "result": "Winner",
            "model": winner["model"],
            "model_id": winner["model_id"],
            "response": winner["response"],
            "response_time": winner["response_time"],
            "word_count": winner["word_count"],
            "scores": winner["scores"],
            "overall_score": winner["overall_score"],
        }


        # Check for tie

        if len(successful) > 1:

            top_score = successful[0][
                "overall_score"
            ]

            tied = [
                item
                for item in successful
                if item["overall_score"]
                == top_score
            ]

            if len(tied) > 1:

                best_response = {
                    "result": "Tie",
                    "models": [
                        item["model"]
                        for item in tied
                    ],
                    "overall_score": top_score,
                }


    # --------------------------------------------------------
    # PUT SUCCESSFUL RESPONSES FIRST
    # --------------------------------------------------------

    ranked_results = (
        successful
        + [
            item
            for item in results
            if item["status"]
            != "success"
        ]
    )


    # --------------------------------------------------------
    # RESPONSE DATA
    # --------------------------------------------------------

    response_data = {
        "prompt": prompt,
        "interaction_type": "comparison",
        "mode": request.mode,
        "attachment": attachment_info,
        "models_requested": len(
            model_config
        ),
        "models_compared": len(
            successful
        ),
        "responses": ranked_results,
        "best_response": best_response,
        "evaluation_method":
            "Lightweight Local Evaluation",
    }


    # --------------------------------------------------------
    # SAVE TO MONGODB
    # --------------------------------------------------------

    history_document = {
        "user_id": user_id,
        **response_data,
        "created_at": datetime.now(
            timezone.utc
        ),
    }


    insert_result = (
        history_collection.insert_one(
            history_document
        )
    )


    response_data["history_id"] = str(
        insert_result.inserted_id
    )


    return response_data


# ============================================================
# INDIVIDUAL MODEL CHAT
# ============================================================

@app.post("/chat")
async def single_model_chat(
    request: ChatRequest,
    current_user: dict = Depends(get_current_user),
):

    prompt = request.prompt.strip()

    model = request.model.lower().strip()


    if not prompt:

        raise HTTPException(
            status_code=400,
            detail="Prompt cannot be empty",
        )


    allowed_models = {
        "gemini": "Gemini",
        "openrouter":
            "OpenRouter Free Model",
        "deepseek": "DeepSeek",
        "qwen": "Qwen",
    }


    if model not in allowed_models:

        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid model. "
                "Choose gemini, openrouter, "
                "deepseek or qwen."
            ),
        )


    user_id = get_user_id(
        current_user
    )

    ai_prompt, attachment_info = prepare_prompt_with_attachment(
        prompt,
        request.file_id,
        user_id,
    )

    if attachment_info and attachment_info["type"] == "image":
        result = image_not_enabled_result(
            model,
            allowed_models[model],
        )
    else:
        result = run_model(
            model,
            allowed_models[model],
            ai_prompt,
        )


    response_data = {
        "prompt": prompt,
        "interaction_type": "single",
        "selected_model": model,
        "attachment": attachment_info,
        "model": result["model"],
        "status": result["status"],
        "response": result.get(
            "response"
        ),
        "response_time": result.get(
            "response_time"
        ),
        "word_count": result.get(
            "word_count",
            0,
        ),
    }


    if result.get("error"):

        response_data["error"] = (
            result["error"]
        )


    history_document = {
        "user_id": user_id,
        **response_data,
        "created_at": datetime.now(
            timezone.utc
        ),
    }


    insert_result = (
        history_collection.insert_one(
            history_document
        )
    )


    response_data["history_id"] = str(
        insert_result.inserted_id
    )


    return response_data


# ============================================================
# GET HISTORY
# ============================================================

@app.get("/history")
async def get_history(
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    cursor = history_collection.find(
        {
            "user_id": user_id,
        }
    ).sort(
        "created_at",
        -1,
    ).limit(50)


    history = []


    for item in cursor:

        interaction_type = item.get(
            "interaction_type",
            "comparison",
        )


        history.append(
            {
                "id": str(
                    item["_id"]
                ),
                "prompt": item.get(
                    "prompt",
                    "",
                ),
                "interaction_type":
                    interaction_type,
                "selected_model":
                    item.get(
                        "selected_model"
                    ),
                "model": item.get(
                    "model"
                ),
                "created_at":
                    item.get(
                        "created_at"
                    ),
            }
        )


    return {
        "count": len(history),
        "history": history,
    }


# ============================================================
# GET ONE HISTORY ITEM
# ============================================================

@app.get("/history/{history_id}")
async def get_history_item(
    history_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    object_id = create_object_id(
        history_id
    )


    item = history_collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


    if not item:

        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )


    item["id"] = str(
        item["_id"]
    )

    del item["_id"]


    return item


# ============================================================
# DELETE HISTORY
# ============================================================

@app.delete("/history/{history_id}")
async def delete_history(
    history_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    object_id = create_object_id(
        history_id
    )


    result = history_collection.delete_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


    if result.deleted_count == 0:

        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )


    return {
        "message":
            "Conversation deleted successfully"
    }


# ============================================================
# FILE UPLOAD
# ============================================================

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    # --------------------------------------------------------
    # CHECK FILE NAME
    # --------------------------------------------------------

    if not file.filename:

        raise HTTPException(
            status_code=400,
            detail="No file selected",
        )


    original_filename = Path(
        file.filename
    ).name


    extension = Path(
        original_filename
    ).suffix.lower()


    # --------------------------------------------------------
    # CHECK EXTENSION
    # --------------------------------------------------------

    if extension not in ALLOWED_EXTENSIONS:

        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported file type. "
                "Allowed types: PDF, TXT, DOCX, "
                "CSV, JSON, JPG, JPEG, PNG, WEBP."
            ),
        )


    # --------------------------------------------------------
    # READ FILE
    # --------------------------------------------------------

    content = await file.read()


    if not content:

        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )


    # --------------------------------------------------------
    # CHECK FILE SIZE
    # --------------------------------------------------------

    if len(content) > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail=(
                "File exceeds the maximum "
                "10 MB upload limit."
            ),
        )


    # --------------------------------------------------------
    # GENERATE SAFE FILE NAME
    # --------------------------------------------------------

    unique_filename = (
        f"{uuid.uuid4().hex}"
        f"{extension}"
    )


    file_path = (
        UPLOAD_DIR
        / unique_filename
    )


    # --------------------------------------------------------
    # SAVE FILE
    # --------------------------------------------------------

    try:

        with open(
            file_path,
            "wb",
        ) as buffer:

            buffer.write(
                content
            )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to save uploaded "
                f"file: {str(e)}"
            ),
        )


    # --------------------------------------------------------
    # FILE TYPE
    # --------------------------------------------------------

    file_type = get_file_type(
        extension
    )


    # --------------------------------------------------------
    # SAVE METADATA TO MONGODB
    # --------------------------------------------------------

    document = {
        "user_id": user_id,
        "original_filename":
            original_filename,
        "stored_filename":
            unique_filename,
        "content_type":
            file.content_type,
        "extension": extension,
        "file_type": file_type,
        "size": len(content),
        "path": str(file_path),
        "created_at": datetime.now(
            timezone.utc
        ),
    }


    result = (
        uploads_collection.insert_one(
            document
        )
    )


    # --------------------------------------------------------
    # RETURN RESULT
    # --------------------------------------------------------

    return {
        "message":
            "File uploaded successfully",
        "file": {
            "id": str(
                result.inserted_id
            ),
            "name":
                original_filename,
            "type":
                file_type,
            "content_type":
                file.content_type,
            "extension":
                extension,
            "size":
                len(content),
            "formatted_size":
                format_file_size(
                    len(content)
                ),
        },
    }


# ============================================================
# GET MY UPLOADS
# ============================================================

@app.get("/uploads")
async def get_uploads(
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    cursor = uploads_collection.find(
        {
            "user_id": user_id,
        }
    ).sort(
        "created_at",
        -1,
    )


    files = []


    for item in cursor:

        files.append(
            {
                "id": str(
                    item["_id"]
                ),
                "name":
                    item.get(
                        "original_filename",
                        "",
                    ),
                "type":
                    item.get(
                        "file_type",
                        "document",
                    ),
                "content_type":
                    item.get(
                        "content_type"
                    ),
                "extension":
                    item.get(
                        "extension"
                    ),
                "size":
                    item.get(
                        "size",
                        0,
                    ),
                "formatted_size":
                    format_file_size(
                        item.get(
                            "size",
                            0,
                        )
                    ),
                "created_at":
                    item.get(
                        "created_at"
                    ),
            }
        )


    return {
        "count": len(files),
        "files": files,
    }


# ============================================================
# GET / DOWNLOAD UPLOADED FILE
# ============================================================

@app.get("/uploads/{file_id}")
async def get_uploaded_file(
    file_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    object_id = create_object_id(
        file_id
    )


    document = uploads_collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


    if not document:

        raise HTTPException(
            status_code=404,
            detail="File not found",
        )


    file_path = Path(
        document["path"]
    )


    if not file_path.exists():

        raise HTTPException(
            status_code=404,
            detail=(
                "File metadata exists but "
                "the physical file was not found."
            ),
        )


    return FileResponse(
        path=str(file_path),
        media_type=document.get(
            "content_type"
        )
        or "application/octet-stream",
        filename=document.get(
            "original_filename",
            file_path.name,
        ),
    )


# ============================================================
# DELETE UPLOADED FILE
# ============================================================

@app.delete("/uploads/{file_id}")
async def delete_uploaded_file(
    file_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
):

    user_id = get_user_id(
        current_user
    )


    object_id = create_object_id(
        file_id
    )


    document = uploads_collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


    if not document:

        raise HTTPException(
            status_code=404,
            detail="File not found",
        )


    file_path = Path(
        document["path"]
    )


    # Delete physical file

    try:

        if file_path.exists():

            file_path.unlink()

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to delete file: "
                f"{str(e)}"
            ),
        )


    # Delete MongoDB metadata

    uploads_collection.delete_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


    return {
        "message":
            "File deleted successfully"
    }


# ============================================================
# APPLICATION END
# ============================================================