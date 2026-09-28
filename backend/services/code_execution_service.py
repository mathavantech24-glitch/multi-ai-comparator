"""
Isolated code execution service.

Supported languages:
- Python
- C
- C++
- Java

Security model:
- Docker container per execution
- Network disabled
- Read-only container filesystem
- Non-root execution
- CPU and memory limits
- PID limit
- Execution timeout
- Output truncation
- No host project directory mounted
- No environment/API secrets passed to containers

IMPORTANT:
Never replace the Docker execution below with direct host-side
subprocess execution of user/AI-generated source code.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Optional


# ============================================================
# CONFIGURATION
# ============================================================

EXECUTION_TIMEOUT_SECONDS = int(
    os.getenv("CODE_EXECUTION_TIMEOUT", "8")
)

MAX_SOURCE_BYTES = int(
    os.getenv("CODE_EXECUTION_MAX_SOURCE_BYTES", "100000")
)

MAX_STDIN_BYTES = int(
    os.getenv("CODE_EXECUTION_MAX_STDIN_BYTES", "10000")
)

MAX_OUTPUT_BYTES = int(
    os.getenv("CODE_EXECUTION_MAX_OUTPUT_BYTES", "50000")
)

MEMORY_LIMIT = os.getenv(
    "CODE_EXECUTION_MEMORY",
    "128m",
)

CPU_LIMIT = os.getenv(
    "CODE_EXECUTION_CPUS",
    "0.50",
)

PID_LIMIT = int(
    os.getenv(
        "CODE_EXECUTION_PIDS_LIMIT",
        "64",
    )
)


# ============================================================
# DOCKER IMAGES
# ============================================================

PYTHON_IMAGE = os.getenv(
    "CODE_RUNNER_PYTHON_IMAGE",
    "python:3.13-alpine",
)

C_IMAGE = os.getenv(
    "CODE_RUNNER_C_IMAGE",
    "gcc:14",
)

CPP_IMAGE = os.getenv(
    "CODE_RUNNER_CPP_IMAGE",
    "gcc:14",
)

JAVA_IMAGE = os.getenv(
    "CODE_RUNNER_JAVA_IMAGE",
    "eclipse-temurin:21-jdk",
)


# ============================================================
# SUPPORTED LANGUAGE CONFIG
# ============================================================

LANGUAGE_ALIASES = {
    "python": "python",
    "py": "python",

    "c": "c",

    "cpp": "cpp",
    "c++": "cpp",
    "cplusplus": "cpp",

    "java": "java",
}


@dataclass(frozen=True)
class LanguageConfig:
    image: str
    filename: str
    command: tuple[str, ...]


LANGUAGES = {
    "python": LanguageConfig(
        image=PYTHON_IMAGE,
        filename="main.py",
        command=(
            "python",
            "-I",
            "/workspace/main.py",
        ),
    ),

    "c": LanguageConfig(
        image=C_IMAGE,
        filename="main.c",
        command=(
            "sh",
            "-c",
            (
                "gcc "
                "/workspace/main.c "
                "-O0 "
                "-o /tmp/program "
                "&& /tmp/program"
            ),
        ),
    ),

    "cpp": LanguageConfig(
        image=CPP_IMAGE,
        filename="main.cpp",
        command=(
            "sh",
            "-c",
            (
                "g++ "
                "/workspace/main.cpp "
                "-O0 "
                "-std=c++17 "
                "-o /tmp/program "
                "&& /tmp/program"
            ),
        ),
    ),

    "java": LanguageConfig(
        image=JAVA_IMAGE,
        filename="Main.java",
        command=(
            "sh",
            "-c",
            (
                "javac "
                "-d /tmp/classes "
                "/workspace/Main.java "
                "&& java "
                "-cp /tmp/classes "
                "Main"
            ),
        ),
    ),
}


# ============================================================
# EXCEPTIONS
# ============================================================

class CodeExecutionError(Exception):
    """Base exception for code execution."""


class UnsupportedLanguageError(CodeExecutionError):
    """Requested language is not supported."""


class SourceTooLargeError(CodeExecutionError):
    """Source code exceeds the configured size limit."""


class InputTooLargeError(CodeExecutionError):
    """stdin exceeds the configured size limit."""


class DockerUnavailableError(CodeExecutionError):
    """Docker CLI/daemon is unavailable."""


# ============================================================
# LANGUAGE NORMALIZATION
# ============================================================

def normalize_language(
    language: str,
) -> str:
    if not language:
        raise UnsupportedLanguageError(
            "Programming language is required."
        )

    normalized = (
        language
        .strip()
        .lower()
    )

    canonical = LANGUAGE_ALIASES.get(
        normalized
    )

    if not canonical:
        supported = ", ".join(
            sorted(LANGUAGES.keys())
        )

        raise UnsupportedLanguageError(
            f"Unsupported language: "
            f"{language}. "
            f"Supported languages: "
            f"{supported}."
        )

    return canonical


# ============================================================
# INPUT VALIDATION
# ============================================================

def validate_source(
    source_code: str,
) -> None:
    if not isinstance(
        source_code,
        str,
    ):
        raise CodeExecutionError(
            "Source code must be a string."
        )

    if not source_code.strip():
        raise CodeExecutionError(
            "Source code cannot be empty."
        )

    source_size = len(
        source_code.encode(
            "utf-8"
        )
    )

    if source_size > MAX_SOURCE_BYTES:
        raise SourceTooLargeError(
            "Source code exceeds the "
            f"{MAX_SOURCE_BYTES}-byte limit."
        )


def validate_stdin(
    stdin: str,
) -> None:
    if not isinstance(
        stdin,
        str,
    ):
        raise CodeExecutionError(
            "stdin must be a string."
        )

    stdin_size = len(
        stdin.encode(
            "utf-8"
        )
    )

    if stdin_size > MAX_STDIN_BYTES:
        raise InputTooLargeError(
            "Program input exceeds the "
            f"{MAX_STDIN_BYTES}-byte limit."
        )


# ============================================================
# DOCKER CHECK
# ============================================================

def ensure_docker_available() -> None:
    docker_path = shutil.which(
        "docker"
    )

    if not docker_path:
        raise DockerUnavailableError(
            "Docker CLI was not found. "
            "Install/start Docker before "
            "using server-side code execution."
        )

    try:
        result = subprocess.run(
            [
                docker_path,
                "info",
                "--format",
                "{{.ServerVersion}}",
            ],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )

    except (
        subprocess.TimeoutExpired,
        OSError,
    ) as error:
        raise DockerUnavailableError(
            "Docker is unavailable."
        ) from error

    if result.returncode != 0:
        raise DockerUnavailableError(
            "Docker daemon is not running "
            "or cannot be accessed."
        )


# ============================================================
# OUTPUT LIMITING
# ============================================================

def truncate_output(
    value: Optional[str],
) -> tuple[str, bool]:
    if not value:
        return "", False

    raw = value.encode(
        "utf-8",
        errors="replace",
    )

    if len(raw) <= MAX_OUTPUT_BYTES:
        return value, False

    truncated = (
        raw[:MAX_OUTPUT_BYTES]
        .decode(
            "utf-8",
            errors="replace",
        )
    )

    truncated += (
        "\n\n[Output truncated]"
    )

    return truncated, True


# ============================================================
# DOCKER COMMAND
# ============================================================

def build_docker_command(
    config: LanguageConfig,
    source_directory: Path,
) -> list[str]:
    """
    Build the isolated docker command.

    Source directory is mounted read-only.
    Compiled files are written to /tmp,
    which is a size-limited tmpfs.
    """

    docker_path = shutil.which(
        "docker"
    )

    if not docker_path:
        raise DockerUnavailableError(
            "Docker CLI was not found."
        )

    source_mount = (
        f"{source_directory.resolve()}"
        ":/workspace:ro"
    )

    command = [
        docker_path,
        "run",
        "--rm",
        "--interactive",

        # No external network access.
        "--network",
        "none",

        # Container root filesystem cannot
        # be modified.
        "--read-only",

        # Run as non-root.
        "--user",
        "65534:65534",

        # Prevent privilege escalation.
        "--security-opt",
        "no-new-privileges:true",

        # Remove Linux capabilities.
        "--cap-drop",
        "ALL",

        # Resource controls.
        "--memory",
        MEMORY_LIMIT,

        "--cpus",
        CPU_LIMIT,

        "--pids-limit",
        str(PID_LIMIT),

        # Writable temporary filesystem only.
        "--tmpfs",
        (
            "/tmp:"
            "rw,noexec,nosuid,"
            "size=64m"
        ),

        # Read-only source mount.
        "--mount",
        (
            "type=bind,"
            f"src={source_directory.resolve()},"
            "dst=/workspace,"
            "readonly"
        ),

        # Keep the working directory explicit.
        "--workdir",
        "/workspace",

        config.image,

        *config.command,
    ]

    return command


# ============================================================
# MAIN EXECUTION FUNCTION
# ============================================================

def execute_code(
    language: str,
    source_code: str,
    stdin: str = "",
) -> dict:
    """
    Execute source code inside an isolated Docker container.

    Returns:
        {
            "success": bool,
            "language": str,
            "stdout": str,
            "stderr": str,
            "exit_code": int | None,
            "execution_time": float,
            "timed_out": bool,
            "output_truncated": bool
        }
    """

    canonical_language = (
        normalize_language(
            language
        )
    )

    validate_source(
        source_code
    )

    validate_stdin(
        stdin
    )

    ensure_docker_available()

    config = LANGUAGES[
        canonical_language
    ]

    started = time.perf_counter()

    with tempfile.TemporaryDirectory(
        prefix="multi_ai_runner_"
    ) as temporary_directory:

        directory = Path(
            temporary_directory
        )

        source_file = (
            directory /
            config.filename
        )

        source_file.write_text(
            source_code,
            encoding="utf-8",
        )

        # The container runs as UID 65534.
        # Make the source readable without
        # granting write permission.
        try:
            source_file.chmod(
                0o444
            )

            directory.chmod(
                0o555
            )

        except OSError:
            # Windows permissions do not map
            # exactly to Unix chmod. Docker
            # still receives the mount as
            # read-only.
            pass

        command = (
            build_docker_command(
                config,
                directory,
            )
        )

        try:
            completed = subprocess.run(
                command,

                input=stdin,

                capture_output=True,

                text=True,

                encoding="utf-8",

                errors="replace",

                timeout=(
                    EXECUTION_TIMEOUT_SECONDS
                ),

                check=False,

                # Do not forward the FastAPI
                # process environment/API keys.
                env={
                    "PATH": os.environ.get(
                        "PATH",
                        "",
                    )
                },
            )

            elapsed = (
                time.perf_counter()
                - started
            )

            stdout, stdout_cut = (
                truncate_output(
                    completed.stdout
                )
            )

            stderr, stderr_cut = (
                truncate_output(
                    completed.stderr
                )
            )

            return {
                "success": (
                    completed.returncode
                    == 0
                ),

                "language":
                    canonical_language,

                "stdout":
                    stdout,

                "stderr":
                    stderr,

                "exit_code":
                    completed.returncode,

                "execution_time":
                    round(
                        elapsed,
                        3,
                    ),

                "timed_out":
                    False,

                "output_truncated": (
                    stdout_cut
                    or stderr_cut
                ),
            }

        except subprocess.TimeoutExpired as error:
            elapsed = (
                time.perf_counter()
                - started
            )

            stdout_value = (
                error.stdout or ""
            )

            stderr_value = (
                error.stderr or ""
            )

            if isinstance(
                stdout_value,
                bytes,
            ):
                stdout_value = (
                    stdout_value.decode(
                        "utf-8",
                        errors="replace",
                    )
                )

            if isinstance(
                stderr_value,
                bytes,
            ):
                stderr_value = (
                    stderr_value.decode(
                        "utf-8",
                        errors="replace",
                    )
                )

            stdout, stdout_cut = (
                truncate_output(
                    stdout_value
                )
            )

            stderr, stderr_cut = (
                truncate_output(
                    stderr_value
                )
            )

            timeout_message = (
                "Execution stopped after "
                f"{EXECUTION_TIMEOUT_SECONDS} "
                "seconds."
            )

            if stderr:
                stderr = (
                    f"{stderr.rstrip()}\n"
                    f"{timeout_message}"
                )

            else:
                stderr = (
                    timeout_message
                )

            return {
                "success":
                    False,

                "language":
                    canonical_language,

                "stdout":
                    stdout,

                "stderr":
                    stderr,

                "exit_code":
                    None,

                "execution_time":
                    round(
                        elapsed,
                        3,
                    ),

                "timed_out":
                    True,

                "output_truncated": (
                    stdout_cut
                    or stderr_cut
                ),
            }

        except OSError as error:
            raise CodeExecutionError(
                "Unable to start the "
                "isolated code runner."
            ) from error


# ============================================================
# SERVICE INFORMATION
# ============================================================

def get_execution_service_info() -> dict:
    """
    Useful later for a /code/languages endpoint.
    """

    return {
        "languages": [
            "python",
            "c",
            "cpp",
            "java",
        ],

        "aliases": {
            "py": "python",
            "c++": "cpp",
        },

        "timeout_seconds":
            EXECUTION_TIMEOUT_SECONDS,

        "max_source_bytes":
            MAX_SOURCE_BYTES,

        "max_stdin_bytes":
            MAX_STDIN_BYTES,

        "max_output_bytes":
            MAX_OUTPUT_BYTES,

        "memory_limit":
            MEMORY_LIMIT,

        "cpu_limit":
            CPU_LIMIT,

        "pids_limit":
            PID_LIMIT,

        "network_access":
            False,

        "isolation":
            "docker",
    }