import json
from services.gemini_service import get_gemini_response


def clean_json_response(text: str):
    """
    Remove Markdown code fences if the evaluator returns JSON
    inside ```json ... ``` blocks.
    """

    cleaned = text.strip()

    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]

    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]

    return cleaned.strip()


def compare_responses(
    prompt: str,
    response_a: str,
    response_b: str
):
    """
    Blindly compare two AI responses.

    Model/provider names are intentionally not supplied
    to the evaluator.
    """

    judge_prompt = f"""
You are an impartial evaluator of AI-generated responses.

A user asked the following question:

USER QUESTION:
{prompt}

Two anonymous AI systems produced answers.

ANSWER A:
{response_a}

ANSWER B:
{response_b}

Evaluate BOTH answers independently and comparatively.

Score each answer from 0 to 100 for these criteria:

1. Relevance
   How directly and appropriately does the answer address the user's question?

2. Accuracy
   How factually and conceptually correct is the answer?
   Do not reward unsupported or misleading statements.

3. Completeness
   Does the answer sufficiently cover the important information needed
   to answer the user's question?

4. Clarity
   Is the answer easy to understand, appropriately written,
   and well presented?

5. Coherence
   Is the answer logically organized and internally consistent?

IMPORTANT RULES:

- Judge only the quality of the answers.
- Do not assume which AI model generated either answer.
- Do not automatically give perfect scores.
- Use differences between the answers when assigning scores.
- A score of 100 should be reserved for an exceptional answer.
- If an answer has weaknesses, reduce the appropriate score.
- The explanation must briefly state why one answer is better,
  or why they are effectively tied.

Return ONLY valid JSON.

Use exactly this structure:

{{
    "answer_a": {{
        "relevance": 0,
        "accuracy": 0,
        "completeness": 0,
        "clarity": 0,
        "coherence": 0
    }},
    "answer_b": {{
        "relevance": 0,
        "accuracy": 0,
        "completeness": 0,
        "clarity": 0,
        "coherence": 0
    }},
    "comparison_reason": "short explanation"
}}
"""

    result = get_gemini_response(judge_prompt)

    cleaned = clean_json_response(result)

    data = json.loads(cleaned)

    return data