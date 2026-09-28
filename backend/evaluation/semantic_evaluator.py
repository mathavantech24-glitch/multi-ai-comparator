import json
from services.gemini_service import get_gemini_response


def evaluate_semantic_quality(prompt: str, response: str):

    evaluation_prompt = f"""
You are an evaluator of AI-generated answers.

Evaluate the following response against the user's question.

USER QUESTION:
{prompt}

AI RESPONSE:
{response}

Give scores from 0 to 100 for:

1. relevance
   - How directly does the response answer the question?

2. completeness
   - Does the response adequately cover what the user asked?

3. clarity
   - Is the response understandable and well organized?

4. coherence
   - Is the response logically consistent and well structured?

Return ONLY valid JSON.

Use exactly this format:

{{
    "relevance": 0,
    "completeness": 0,
    "clarity": 0,
    "coherence": 0
}}
"""

    result = get_gemini_response(evaluation_prompt)

    # Remove Markdown code fences if Gemini returns them
    cleaned = result.strip()

    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]

    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]

    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]

    cleaned = cleaned.strip()

    scores = json.loads(cleaned)

    return {
        "relevance": float(scores["relevance"]),
        "completeness": float(scores["completeness"]),
        "clarity": float(scores["clarity"]),
        "coherence": float(scores["coherence"])
    }