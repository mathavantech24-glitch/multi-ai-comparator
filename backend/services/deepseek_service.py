import os
import requests

from dotenv import load_dotenv


load_dotenv()


OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

URL = "https://openrouter.ai/api/v1/chat/completions"


def get_deepseek_response(prompt: str):

    if not OPENROUTER_API_KEY:
        raise ValueError(
            "OPENROUTER_API_KEY was not found in the .env file."
        )

    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json"
    }

    data = {
        # Start with the general DeepSeek chat route.
        "model": "deepseek/deepseek-chat",

        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ],

        "temperature": 0.7,
        "max_tokens": 800
    }

    response = requests.post(
        URL,
        headers=headers,
        json=data,
        timeout=90
    )

    if response.status_code != 200:
        raise Exception(
            f"DeepSeek API Error {response.status_code}: "
            f"{response.text}"
        )

    result = response.json()

    return result[
        "choices"
    ][0][
        "message"
    ][
        "content"
    ]
