from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from services.code_execution_service import (
    CodeExecutionError,
    DockerUnavailableError,
    InputTooLargeError,
    SourceTooLargeError,
    UnsupportedLanguageError,
    execute_code,
    get_execution_service_info,
)


router = APIRouter(
    prefix="/code",
    tags=["Code Execution"],
)


# ============================================================
# REQUEST MODEL
# ============================================================

class CodeRunRequest(BaseModel):
    language: str = Field(
        ...,
        min_length=1,
        max_length=30,
    )

    code: str = Field(
        ...,
        min_length=1,
    )

    stdin: str = ""


# ============================================================
# SERVICE INFORMATION
# ============================================================

@router.get("/languages")
def get_languages():
    """
    Return supported execution languages
    and current runner limits.
    """

    return get_execution_service_info()


# ============================================================
# RUN CODE
# ============================================================

@router.post("/run")
def run_code(
    request: CodeRunRequest,
):
    """
    Execute Python, C, C++ or Java code
    inside the isolated Docker runner.
    """

    try:
        result = execute_code(
            language=request.language,
            source_code=request.code,
            stdin=request.stdin,
        )

        return result

    except UnsupportedLanguageError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except SourceTooLargeError as error:
        raise HTTPException(
            status_code=413,
            detail=str(error),
        ) from error

    except InputTooLargeError as error:
        raise HTTPException(
            status_code=413,
            detail=str(error),
        ) from error

    except DockerUnavailableError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error

    except CodeExecutionError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        print(
            "Unexpected code execution error:",
            repr(error),
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "The isolated code execution "
                "service failed."
            ),
        ) from error