from typing import Optional


# ============================================================
# MODEL ROUTING CONFIGURATION
# ============================================================

MODEL_CAPABILITIES = {
    "gemini": {
        "general",
        "reasoning",
        "coding",
        "document",
    },

    "openrouter": {
        "general",
        "reasoning",
        "coding",
        "document",
    },

    "deepseek": {
        "general",
        "reasoning",
        "coding",
    },

    "qwen": {
        "general",
        "reasoning",
        "coding",
        "document",
    },
}


# ============================================================
# PROMPT CLASSIFICATION
# ============================================================

def classify_prompt(
    prompt: str,
    attachment_type: Optional[str] = None,
) -> str:

    text = prompt.lower().strip()

    # ------------------------
    # IMAGE
    # ------------------------

    if attachment_type == "image":
        return "vision"

    # ------------------------
    # DOCUMENT
    # ------------------------

    if attachment_type == "document":
        return "document"

    # ------------------------
    # CODING
    # ------------------------

    coding_words = [
        "code",
        "python",
        "java",
        "javascript",
        "react",
        "fastapi",
        "html",
        "css",
        "sql",
        "mongodb",
        "api",
        "debug",
        "error",
        "function",
        "class",
        "program",
    ]

    if any(
        word in text
        for word in coding_words
    ):
        return "coding"

    # ------------------------
    # REASONING
    # ------------------------

    reasoning_words = [
        "why",
        "analyze",
        "analyse",
        "compare",
        "reason",
        "solve",
        "calculate",
        "explain step",
        "advantages and disadvantages",
        "difference between",
    ]

    if any(
        word in text
        for word in reasoning_words
    ):
        return "reasoning"

    return "general"


# ============================================================
# MODEL SELECTION
# ============================================================

def select_model(
    prompt: str,
    attachment_type: Optional[str] = None,
):

    task = classify_prompt(
        prompt,
        attachment_type,
    )

    # Coding priority
    if task == "coding":

        priority = [
            "deepseek",
            "qwen",
            "openrouter",
            "gemini",
        ]

    # Reasoning priority
    elif task == "reasoning":

        priority = [
            "deepseek",
            "gemini",
            "qwen",
            "openrouter",
        ]

    # Documents
    elif task == "document":

        priority = [
            "gemini",
            "qwen",
            "openrouter",
        ]

    # Vision will be implemented next
    elif task == "vision":

        priority = [
            "gemini",
        ]

    # General chat
    else:

        priority = [
            "gemini",
            "openrouter",
            "qwen",
            "deepseek",
        ]

    return {
        "task": task,
        "selected_model": priority[0],
        "priority": priority,
    }