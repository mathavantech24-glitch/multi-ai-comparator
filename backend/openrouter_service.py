import os
import requests

from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("OPENROUTER_API_KEY")


def get_openrouter_response(prompt: str):
    if not api_key:
        raise Exception("OPENROUTER_API_KEY is missing from .env")

    url = "https://openrouter.ai/api/v1/chat/completions"

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://127.0.0.1:8000",
        "X-Title": "Multi AI Comparator"
    }

    data = {
        "model": "openrouter/free",
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ]
    }

    response = requests.post(
        url,
        headers=headers,
        json=data,
        timeout=60
    )

    if response.status_code != 200:
        raise Exception(
            f"OpenRouter status={response.status_code}, "
            f"response={response.text}"
        )

    result = response.json()

    return result["choices"][0]["message"]["content"]
