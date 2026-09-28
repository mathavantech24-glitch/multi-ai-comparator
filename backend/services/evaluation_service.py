# ============================================================
# RESPONSE EVALUATION SERVICE
# Multi AI Response Comparator
#
# Purpose:
#   Evaluate and rank responses returned by multiple AI models.
#
# Scores:
#   - Relevance
#   - Completeness
#   - Clarity
#   - Structure
#   - Conciseness
#   - Overall Score
#
# This evaluator is:
#   - Local
#   - Free
#   - Deterministic
#   - No external AI API required
# ============================================================

import math
import re
from collections import Counter
from typing import Any, Dict, List, Optional, Set


# ============================================================
# CONFIGURATION
# ============================================================

SCORE_MIN = 0.0
SCORE_MAX = 10.0

# Final weighted score.
#
# Total = 1.00
WEIGHTS = {
    "relevance": 0.30,
    "completeness": 0.25,
    "clarity": 0.20,
    "structure": 0.15,
    "conciseness": 0.10,
}


# ============================================================
# COMMON STOP WORDS
# ============================================================

STOP_WORDS = {
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "been",
    "being",
    "but",
    "by",
    "can",
    "could",
    "did",
    "do",
    "does",
    "for",
    "from",
    "had",
    "has",
    "have",
    "he",
    "her",
    "here",
    "hers",
    "him",
    "his",
    "how",
    "i",
    "if",
    "in",
    "into",
    "is",
    "it",
    "its",
    "me",
    "more",
    "most",
    "my",
    "of",
    "on",
    "or",
    "our",
    "ours",
    "please",
    "she",
    "should",
    "so",
    "some",
    "such",
    "than",
    "that",
    "the",
    "their",
    "them",
    "then",
    "there",
    "these",
    "they",
    "this",
    "those",
    "to",
    "too",
    "up",
    "us",
    "was",
    "we",
    "were",
    "what",
    "when",
    "where",
    "which",
    "who",
    "why",
    "will",
    "with",
    "would",
    "you",
    "your",
}


# ============================================================
# TASK / INSTRUCTION WORDS
# ============================================================

TASK_WORDS = {
    "analyze",
    "answer",
    "compare",
    "create",
    "define",
    "describe",
    "discuss",
    "evaluate",
    "explain",
    "extract",
    "generate",
    "give",
    "identify",
    "list",
    "provide",
    "review",
    "show",
    "summarize",
    "summary",
    "tell",
    "write",
}


# ============================================================
# BASIC UTILITIES
# ============================================================

def clamp(
    value: float,
    minimum: float = SCORE_MIN,
    maximum: float = SCORE_MAX,
) -> float:
    """
    Keep a score between minimum and maximum.
    """

    return max(
        minimum,
        min(
            maximum,
            value,
        ),
    )


def round_score(
    value: float,
) -> float:
    """
    Clamp and round a score to two decimal places.
    """

    return round(
        clamp(value),
        2,
    )


# ============================================================
# NORMALIZE TEXT
# ============================================================

def normalize_text(
    text: Any,
) -> str:
    """
    Convert input into clean text.
    """

    if text is None:
        return ""

    text = str(
        text
    ).strip()

    if not text:
        return ""

    text = re.sub(
        r"[ \t]+",
        " ",
        text,
    )

    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text,
    )

    return text.strip()


# ============================================================
# TOKENIZATION
# ============================================================

def tokenize(
    text: str,
) -> List[str]:
    """
    Extract lowercase alphanumeric words.
    """

    text = normalize_text(
        text
    ).lower()

    return re.findall(
        r"[a-zA-Z0-9']+",
        text,
    )


def content_tokens(
    text: str,
) -> List[str]:
    """
    Remove common stop words.
    """

    return [
        token
        for token in tokenize(text)
        if (
            token not in STOP_WORDS
            and len(token) > 1
        )
    ]


def unique_content_tokens(
    text: str,
) -> Set[str]:
    return set(
        content_tokens(
            text
        )
    )


# ============================================================
# SENTENCE SPLITTING
# ============================================================

def split_sentences(
    text: str,
) -> List[str]:
    """
    Simple sentence splitter.
    """

    text = normalize_text(
        text
    )

    if not text:
        return []

    parts = re.split(
        r"(?<=[.!?])\s+|\n+",
        text,
    )

    return [
        sentence.strip()
        for sentence in parts
        if sentence.strip()
    ]


# ============================================================
# RESPONSE STATISTICS
# ============================================================

def get_text_statistics(
    text: str,
) -> Dict[str, Any]:

    text = normalize_text(
        text
    )

    words = tokenize(
        text
    )

    sentences = split_sentences(
        text
    )

    paragraphs = [
        paragraph.strip()
        for paragraph in re.split(
            r"\n\s*\n",
            text,
        )
        if paragraph.strip()
    ]

    word_count = len(
        words
    )

    sentence_count = len(
        sentences
    )

    paragraph_count = len(
        paragraphs
    )

    if sentence_count:

        average_sentence_length = (
            word_count
            / sentence_count
        )

    else:

        average_sentence_length = (
            float(word_count)
        )

    if word_count:

        average_word_length = (
            sum(
                len(word)
                for word in words
            )
            / word_count
        )

    else:

        average_word_length = 0.0

    unique_words = len(
        set(words)
    )

    lexical_diversity = (
        unique_words / word_count
        if word_count
        else 0
    )

    return {
        "character_count": len(
            text
        ),
        "word_count": word_count,
        "sentence_count": sentence_count,
        "paragraph_count": paragraph_count,
        "average_sentence_length": round(
            average_sentence_length,
            2,
        ),
        "average_word_length": round(
            average_word_length,
            2,
        ),
        "unique_word_count": unique_words,
        "lexical_diversity": round(
            lexical_diversity,
            3,
        ),
    }


# ============================================================
# EXTRACT PROMPT KEYWORDS
# ============================================================

def extract_prompt_keywords(
    prompt: str,
    max_keywords: int = 20,
) -> List[str]:
    """
    Extract important keywords from the user prompt.

    Repeated terms receive slightly higher priority.
    """

    tokens = content_tokens(
        prompt
    )

    # Remove generic instruction verbs when there are
    # enough subject/content words available.
    subject_tokens = [
        token
        for token in tokens
        if token not in TASK_WORDS
    ]

    if subject_tokens:
        tokens = subject_tokens

    frequencies = Counter(
        tokens
    )

    # Preserve prompt order while preferring repeated words.
    first_position = {}

    for index, token in enumerate(
        tokens
    ):
        if token not in first_position:
            first_position[token] = index

    ranked = sorted(
        frequencies.keys(),
        key=lambda token: (
            -frequencies[token],
            first_position[token],
        ),
    )

    return ranked[
        :max_keywords
    ]


# ============================================================
# RELEVANCE SCORE
# ============================================================

def calculate_relevance_score(
    prompt: str,
    response: str,
) -> float:
    """
    Estimate how closely the response relates to the prompt.

    Uses:
        - Prompt keyword coverage
        - Content vocabulary overlap
    """

    prompt_keywords = (
        extract_prompt_keywords(
            prompt
        )
    )

    response_tokens = (
        unique_content_tokens(
            response
        )
    )

    prompt_tokens = (
        unique_content_tokens(
            prompt
        )
    )

    if not prompt_tokens:

        return 7.0

    # --------------------------------------------------------
    # KEYWORD COVERAGE
    # --------------------------------------------------------

    if prompt_keywords:

        matched_keywords = sum(
            1
            for keyword in prompt_keywords
            if keyword in response_tokens
        )

        keyword_coverage = (
            matched_keywords
            / len(prompt_keywords)
        )

    else:

        keyword_coverage = 0.0

    # --------------------------------------------------------
    # TOKEN OVERLAP
    # --------------------------------------------------------

    overlap = len(
        prompt_tokens
        &
        response_tokens
    )

    token_overlap = (
        overlap
        / max(
            len(prompt_tokens),
            1,
        )
    )

    # --------------------------------------------------------
    # SCORE
    # --------------------------------------------------------

    score = (
        2.0
        +
        keyword_coverage * 5.0
        +
        token_overlap * 3.0
    )

    return round_score(
        score
    )


# ============================================================
# COMPLETENESS SCORE
# ============================================================

def calculate_completeness_score(
    prompt: str,
    response: str,
) -> float:
    """
    Estimate whether the answer sufficiently addresses
    the user's request.

    This remains a heuristic; it does not prove factual
    completeness.
    """

    response = normalize_text(
        response
    )

    if not response:
        return 0.0

    stats = (
        get_text_statistics(
            response
        )
    )

    keywords = (
        extract_prompt_keywords(
            prompt
        )
    )

    response_tokens = (
        unique_content_tokens(
            response
        )
    )

    # --------------------------------------------------------
    # KEYWORD COVERAGE
    # --------------------------------------------------------

    if keywords:

        matched = sum(
            1
            for keyword in keywords
            if keyword in response_tokens
        )

        coverage = (
            matched
            / len(keywords)
        )

    else:

        coverage = 0.7

    # --------------------------------------------------------
    # RESPONSE DEPTH
    # --------------------------------------------------------

    word_count = (
        stats[
            "word_count"
        ]
    )

    if word_count >= 180:
        depth_score = 1.0

    elif word_count >= 120:
        depth_score = 0.90

    elif word_count >= 80:
        depth_score = 0.80

    elif word_count >= 50:
        depth_score = 0.70

    elif word_count >= 30:
        depth_score = 0.55

    elif word_count >= 15:
        depth_score = 0.40

    else:
        depth_score = 0.20

    # --------------------------------------------------------
    # MULTI-PART PROMPT DETECTION
    # --------------------------------------------------------

    prompt_lower = (
        prompt.lower()
    )

    multi_part_indicators = [
        " and ",
        "compare",
        "difference",
        "advantages",
        "disadvantages",
        "pros",
        "cons",
        "steps",
        "list",
    ]

    multi_part = any(
        indicator in prompt_lower
        for indicator
        in multi_part_indicators
    )

    structure_bonus = 0.0

    if multi_part:

        if (
            "\n" in response
            or
            re.search(
                r"(?m)^\s*[-*•]\s+",
                response,
            )
            or
            re.search(
                r"(?m)^\s*\d+[.)]\s+",
                response,
            )
        ):
            structure_bonus = 0.7

    score = (
        2.0
        +
        coverage * 5.0
        +
        depth_score * 2.3
        +
        structure_bonus
    )

    return round_score(
        score
    )


# ============================================================
# CLARITY SCORE
# ============================================================

def calculate_clarity_score(
    response: str,
) -> float:
    """
    Estimate readability and clarity.
    """

    response = normalize_text(
        response
    )

    if not response:
        return 0.0

    stats = (
        get_text_statistics(
            response
        )
    )

    average_sentence_length = (
        stats[
            "average_sentence_length"
        ]
    )

    average_word_length = (
        stats[
            "average_word_length"
        ]
    )

    sentence_count = (
        stats[
            "sentence_count"
        ]
    )

    score = 10.0

    # --------------------------------------------------------
    # SENTENCE LENGTH
    # --------------------------------------------------------

    if average_sentence_length > 45:
        score -= 3.0

    elif average_sentence_length > 35:
        score -= 2.0

    elif average_sentence_length > 28:
        score -= 1.0

    elif (
        average_sentence_length < 4
        and sentence_count > 2
    ):
        score -= 1.0

    # --------------------------------------------------------
    # WORD COMPLEXITY
    # --------------------------------------------------------

    if average_word_length > 8:
        score -= 1.5

    elif average_word_length > 7:
        score -= 0.75

    # --------------------------------------------------------
    # EXTREMELY SHORT ANSWER
    # --------------------------------------------------------

    if stats["word_count"] < 5:
        score -= 3.0

    elif stats["word_count"] < 10:
        score -= 1.5

    # --------------------------------------------------------
    # PUNCTUATION / SENTENCE SIGNAL
    # --------------------------------------------------------

    if (
        stats["word_count"] > 30
        and
        not re.search(
            r"[.!?]",
            response,
        )
    ):
        score -= 1.5

    return round_score(
        score
    )


# ============================================================
# STRUCTURE SCORE
# ============================================================

def calculate_structure_score(
    response: str,
) -> float:
    """
    Evaluate organization and formatting.
    """

    response = normalize_text(
        response
    )

    if not response:
        return 0.0

    stats = (
        get_text_statistics(
            response
        )
    )

    word_count = (
        stats[
            "word_count"
        ]
    )

    # Short answers do not require elaborate formatting.
    if word_count <= 25:

        if word_count >= 5:
            return 8.0

        return 6.0

    score = 5.0

    # --------------------------------------------------------
    # PARAGRAPHS
    # --------------------------------------------------------

    if stats[
        "paragraph_count"
    ] >= 2:
        score += 1.0

    # --------------------------------------------------------
    # BULLET LIST
    # --------------------------------------------------------

    if re.search(
        r"(?m)^\s*[-*•]\s+",
        response,
    ):
        score += 1.0

    # --------------------------------------------------------
    # NUMBERED LIST
    # --------------------------------------------------------

    if re.search(
        r"(?m)^\s*\d+[.)]\s+",
        response,
    ):
        score += 1.0

    # --------------------------------------------------------
    # MARKDOWN HEADINGS
    # --------------------------------------------------------

    if re.search(
        r"(?m)^\s*#{1,6}\s+",
        response,
    ):
        score += 1.0

    # --------------------------------------------------------
    # COLON / LABEL STRUCTURE
    # --------------------------------------------------------

    if re.search(
        r"(?m)^[A-Za-z][^\n:]{1,40}:\s*",
        response,
    ):
        score += 0.5

    # --------------------------------------------------------
    # CODE BLOCK
    # --------------------------------------------------------

    if "```" in response:
        score += 0.5

    return round_score(
        score
    )


# ============================================================
# REPETITION DETECTION
# ============================================================

def calculate_repetition_ratio(
    response: str,
) -> float:
    """
    Estimate repeated sentences.

    0.0 = no repeated sentences
    1.0 = highly repetitive
    """

    sentences = [
        sentence.lower().strip()
        for sentence
        in split_sentences(
            response
        )
        if len(
            sentence.split()
        ) >= 3
    ]

    if len(
        sentences
    ) <= 1:
        return 0.0

    unique_sentences = set(
        sentences
    )

    repeated = (
        len(sentences)
        -
        len(unique_sentences)
    )

    return (
        repeated
        /
        len(sentences)
    )


# ============================================================
# CONCISENESS SCORE
# ============================================================

def calculate_conciseness_score(
    prompt: str,
    response: str,
) -> float:
    """
    Reward sufficient answers while penalizing obvious
    unnecessary repetition and extreme verbosity.
    """

    response = normalize_text(
        response
    )

    if not response:
        return 0.0

    stats = (
        get_text_statistics(
            response
        )
    )

    word_count = (
        stats[
            "word_count"
        ]
    )

    prompt_word_count = len(
        tokenize(
            prompt
        )
    )

    repetition_ratio = (
        calculate_repetition_ratio(
            response
        )
    )

    score = 10.0

    # --------------------------------------------------------
    # TOO SHORT
    # --------------------------------------------------------

    if word_count < 5:
        score -= 4.0

    elif word_count < 10:
        score -= 2.0

    # --------------------------------------------------------
    # EXCESSIVE LENGTH
    #
    # Use a generous threshold because some prompts
    # legitimately require detailed answers.
    # --------------------------------------------------------

    expected_reference = max(
        120,
        prompt_word_count * 15,
    )

    if (
        word_count
        >
        expected_reference * 3
    ):
        score -= 2.5

    elif (
        word_count
        >
        expected_reference * 2
    ):
        score -= 1.5

    # --------------------------------------------------------
    # REPETITION
    # --------------------------------------------------------

    score -= (
        repetition_ratio
        * 5.0
    )

    return round_score(
        score
    )


# ============================================================
# OVERALL SCORE
# ============================================================

def calculate_overall_score(
    relevance: float,
    completeness: float,
    clarity: float,
    structure: float,
    conciseness: float,
) -> float:

    overall = (
        relevance
        * WEIGHTS[
            "relevance"
        ]
        +
        completeness
        * WEIGHTS[
            "completeness"
        ]
        +
        clarity
        * WEIGHTS[
            "clarity"
        ]
        +
        structure
        * WEIGHTS[
            "structure"
        ]
        +
        conciseness
        * WEIGHTS[
            "conciseness"
        ]
    )

    return round_score(
        overall
    )


# ============================================================
# SCORE LABEL
# ============================================================

def get_score_label(
    score: float,
) -> str:

    if score >= 9.0:
        return "Excellent"

    if score >= 8.0:
        return "Very Good"

    if score >= 7.0:
        return "Good"

    if score >= 6.0:
        return "Fair"

    if score >= 5.0:
        return "Average"

    return "Needs Improvement"


# ============================================================
# EVALUATE ONE RESPONSE
# ============================================================

def evaluate_response(
    prompt: str,
    response: str,
) -> Dict[str, Any]:
    """
    Evaluate one successful AI response.
    """

    prompt = normalize_text(
        prompt
    )

    response = normalize_text(
        response
    )

    if not response:

        return {
            "relevance_score": 0.0,
            "completeness_score": 0.0,
            "clarity_score": 0.0,
            "structure_score": 0.0,
            "conciseness_score": 0.0,
            "overall_score": 0.0,
            "score_label": (
                "Needs Improvement"
            ),
            "statistics": (
                get_text_statistics(
                    ""
                )
            ),
        }

    relevance = (
        calculate_relevance_score(
            prompt,
            response,
        )
    )

    completeness = (
        calculate_completeness_score(
            prompt,
            response,
        )
    )

    clarity = (
        calculate_clarity_score(
            response
        )
    )

    structure = (
        calculate_structure_score(
            response
        )
    )

    conciseness = (
        calculate_conciseness_score(
            prompt,
            response,
        )
    )

    overall = (
        calculate_overall_score(
            relevance,
            completeness,
            clarity,
            structure,
            conciseness,
        )
    )

    return {
        "relevance_score": (
            relevance
        ),
        "completeness_score": (
            completeness
        ),
        "clarity_score": (
            clarity
        ),
        "structure_score": (
            structure
        ),
        "conciseness_score": (
            conciseness
        ),
        "overall_score": (
            overall
        ),
        "score_label": (
            get_score_label(
                overall
            )
        ),
        "statistics": (
            get_text_statistics(
                response
            )
        ),
    }


# ============================================================
# EVALUATE MULTIPLE RESPONSES
# ============================================================

def evaluate_responses(
    prompt: str,
    responses: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    Evaluate all successful responses.

    Expected input:

    [
        {
            "model": "Gemini",
            "status": "success",
            "response": "..."
        },
        ...
    ]

    Returns the same response objects with:
        evaluation
        scores
        overall_score
        rank
    """

    evaluated = []

    for original_item in responses:

        # Copy so the caller's original object is not
        # unexpectedly modified.
        item = dict(
            original_item
        )

        status = (
            item.get(
                "status",
                "error",
            )
        )

        response_text = (
            item.get(
                "response"
            )
        )

        # ----------------------------------------------------
        # FAILED MODEL
        # ----------------------------------------------------

        if (
            status != "success"
            or
            not response_text
        ):

            item[
                "evaluation"
            ] = None

            item[
                "scores"
            ] = None

            item[
                "overall_score"
            ] = 0.0

            item[
                "rank"
            ] = None

            evaluated.append(
                item
            )

            continue

        # ----------------------------------------------------
        # EVALUATE
        # ----------------------------------------------------

        evaluation = (
            evaluate_response(
                prompt,
                response_text,
            )
        )

        item[
            "evaluation"
        ] = evaluation

        # Keep "scores" for compatibility with your
        # current React/main.py implementation.
        item[
            "scores"
        ] = {
            "relevance_score": (
                evaluation[
                    "relevance_score"
                ]
            ),
            "completeness_score": (
                evaluation[
                    "completeness_score"
                ]
            ),
            "clarity_score": (
                evaluation[
                    "clarity_score"
                ]
            ),
            "structure_score": (
                evaluation[
                    "structure_score"
                ]
            ),
            "conciseness_score": (
                evaluation[
                    "conciseness_score"
                ]
            ),
            "overall_score": (
                evaluation[
                    "overall_score"
                ]
            ),
        }

        item[
            "overall_score"
        ] = (
            evaluation[
                "overall_score"
            ]
        )

        item[
            "rank"
        ] = None

        evaluated.append(
            item
        )

    # ========================================================
    # RANK SUCCESSFUL RESPONSES
    # ========================================================

    successful = [
        item
        for item in evaluated
        if (
            item.get(
                "status"
            )
            == "success"
            and
            item.get(
                "response"
            )
        )
    ]

    successful.sort(
        key=lambda item: (
            item.get(
                "overall_score",
                0,
            ),
            -float(
                item.get(
                    "response_time",
                    0,
                )
                or 0
            ),
        ),
        reverse=True,
    )

    # ========================================================
    # ASSIGN RANKS
    # ========================================================

    previous_score = None
    previous_rank = 0

    for index, item in enumerate(
        successful,
        start=1,
    ):

        current_score = (
            item.get(
                "overall_score",
                0,
            )
        )

        if (
            previous_score is not None
            and
            math.isclose(
                current_score,
                previous_score,
                abs_tol=0.001,
            )
        ):

            item[
                "rank"
            ] = previous_rank

        else:

            item[
                "rank"
            ] = index

            previous_rank = index

        previous_score = (
            current_score
        )

    # ========================================================
    # RETURN SUCCESS FIRST, THEN FAILED MODELS
    # ========================================================

    failed = [
        item
        for item in evaluated
        if not (
            item.get(
                "status"
            )
            == "success"
            and
            item.get(
                "response"
            )
        )
    ]

    return (
        successful
        +
        failed
    )


# ============================================================
# FIND WINNER
# ============================================================

def select_best_response(
    evaluated_responses: List[
        Dict[str, Any]
    ],
) -> Optional[Dict[str, Any]]:
    """
    Select the highest-ranked successful response.

    If multiple responses have the exact same score,
    return a Tie result.
    """

    successful = [
        item
        for item in evaluated_responses
        if (
            item.get(
                "status"
            )
            == "success"
            and
            item.get(
                "response"
            )
        )
    ]

    if not successful:
        return None

    successful.sort(
        key=lambda item: (
            item.get(
                "overall_score",
                0,
            )
        ),
        reverse=True,
    )

    highest_score = (
        successful[0].get(
            "overall_score",
            0,
        )
    )

    tied = [
        item
        for item in successful
        if math.isclose(
            item.get(
                "overall_score",
                0,
            ),
            highest_score,
            abs_tol=0.001,
        )
    ]

    # ========================================================
    # TIE
    # ========================================================

    if len(
        tied
    ) > 1:

        return {
            "result": "Tie",
            "models": [
                item.get(
                    "model",
                    "Unknown"
                )
                for item in tied
            ],
            "model_ids": [
                item.get(
                    "model_id"
                )
                for item in tied
            ],
            "overall_score": (
                highest_score
            ),
            "score_label": (
                get_score_label(
                    highest_score
                )
            ),
        }

    # ========================================================
    # WINNER
    # ========================================================

    winner = (
        successful[0]
    )

    evaluation = (
        winner.get(
            "evaluation"
        )
        or {}
    )

    return {
        "result": "Winner",

        "model": (
            winner.get(
                "model"
            )
        ),

        "model_id": (
            winner.get(
                "model_id"
            )
        ),

        "response": (
            winner.get(
                "response"
            )
        ),

        "response_time": (
            winner.get(
                "response_time",
                0,
            )
        ),

        "word_count": (
            winner.get(
                "word_count",
                0,
            )
        ),

        "overall_score": (
            winner.get(
                "overall_score",
                0,
            )
        ),

        "score_label": (
            evaluation.get(
                "score_label"
            )
        ),

        "scores": (
            winner.get(
                "scores"
            )
        ),
    }


# ============================================================
# FULL COMPARISON EVALUATION
# ============================================================

def evaluate_comparison(
    prompt: str,
    responses: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Main function intended for main.py.

    Usage:

        evaluation = evaluate_comparison(
            prompt,
            results,
        )

        ranked_results = evaluation["responses"]
        best_response = evaluation["best_response"]
    """

    evaluated_responses = (
        evaluate_responses(
            prompt,
            responses,
        )
    )

    best_response = (
        select_best_response(
            evaluated_responses
        )
    )

    successful_count = sum(
        1
        for item in evaluated_responses
        if (
            item.get(
                "status"
            )
            == "success"
            and
            item.get(
                "response"
            )
        )
    )

    failed_count = (
        len(
            evaluated_responses
        )
        -
        successful_count
    )

    return {
        "responses": (
            evaluated_responses
        ),

        "best_response": (
            best_response
        ),

        "successful_models": (
            successful_count
        ),

        "failed_models": (
            failed_count
        ),

        "evaluation_method": (
            "Local Multi-Criteria Evaluation"
        ),

        "weights": {
            "relevance": (
                WEIGHTS[
                    "relevance"
                ]
            ),
            "completeness": (
                WEIGHTS[
                    "completeness"
                ]
            ),
            "clarity": (
                WEIGHTS[
                    "clarity"
                ]
            ),
            "structure": (
                WEIGHTS[
                    "structure"
                ]
            ),
            "conciseness": (
                WEIGHTS[
                    "conciseness"
                ]
            ),
        },
    }


# ============================================================
# SERVICE STATUS
# ============================================================

def get_evaluation_service_status() -> Dict[str, Any]:

    return {
        "available": True,

        "method": (
            "Local Multi-Criteria Evaluation"
        ),

        "api_required": False,

        "score_range": {
            "minimum": SCORE_MIN,
            "maximum": SCORE_MAX,
        },

        "criteria": [
            "relevance",
            "completeness",
            "clarity",
            "structure",
            "conciseness",
        ],

        "weights": dict(
            WEIGHTS
        ),
    }