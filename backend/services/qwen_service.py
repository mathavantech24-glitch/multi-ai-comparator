import os
import time
import requests
from dotenv import load_dotenv


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

QWEN_MODEL = "qwen/qwen3.8-27b:free"

OPENROUTER_URL = (
    "https://openrouter.ai/api/v1/chat/completions"
)


# ============================================================
# CONFIGURATION
# ============================================================

REQUEST_TIMEOUT = 60

MAX_RETRIES = 2

# Retry delays:
# first retry  -> 2 seconds
# second retry -> 5 seconds
RETRY_DELAYS = [2, 5]


# ============================================================
# QWEN RESPONSE
# ============================================================

def get_qwen_response(prompt: str) -> str:

    # --------------------------------------------------------
    # VALIDATE API KEY
    # --------------------------------------------------------

    if not OPENROUTER_API_KEY:

        raise Exception(
            "OPENROUTER_API_KEY is missing from .env"
        )


    # --------------------------------------------------------
    # VALIDATE PROMPT
    # --------------------------------------------------------

    if not prompt or not prompt.strip():

        raise ValueError(
            "Prompt cannot be empty."
        )


    prompt = prompt.strip()


    # --------------------------------------------------------
    # HEADERS
    # --------------------------------------------------------

    headers = {

        "Authorization":
            f"Bearer {OPENROUTER_API_KEY}",

        "Content-Type":
            "application/json",

        # Optional OpenRouter metadata
        "HTTP-Referer":
            "http://localhost:5173",

        "X-Title":
            "Multi AI Response Comparator"
    }


    # --------------------------------------------------------
    # REQUEST BODY
    # --------------------------------------------------------

    payload = {

        "model":
            QWEN_MODEL,

        "messages": [

            {
                "role": "system",

                "content": (
                    "You are a helpful AI assistant. "
                    "Answer the user's question clearly, "
                    "accurately, and concisely."
                )
            },

            {
                "role": "user",
                "content": prompt
            }

        ],

        "temperature":
            0.7,

        "max_tokens":
            1000
    }


    # --------------------------------------------------------
    # RETRY LOOP
    # --------------------------------------------------------

    total_attempts = (
        MAX_RETRIES + 1
    )


    for attempt in range(
        total_attempts
    ):

        try:

            response = requests.post(

                OPENROUTER_URL,

                headers=headers,

                json=payload,

                timeout=
                    REQUEST_TIMEOUT
            )


            # =================================================
            # SUCCESS
            # =================================================

            if response.status_code == 200:

                data = response.json()


                # ---------------------------------------------
                # VALIDATE RESPONSE FORMAT
                # ---------------------------------------------

                choices = data.get(
                    "choices"
                )


                if not choices:

                    raise Exception(
                        "Qwen returned no choices."
                    )


                message = (
                    choices[0]
                    .get(
                        "message",
                        {}
                    )
                )


                content = message.get(
                    "content"
                )


                if not content:

                    raise Exception(
                        "Qwen returned an empty response."
                    )


                return content.strip()


            # =================================================
            # RATE LIMIT
            # =================================================

            if response.status_code == 429:

                # Retry only when another attempt exists.

                if attempt < MAX_RETRIES:

                    delay = RETRY_DELAYS[
                        min(
                            attempt,
                            len(
                                RETRY_DELAYS
                            ) - 1
                        )
                    ]


                    print(
                        f"Qwen rate limited (429). "
                        f"Retrying in {delay} seconds... "
                        f"Attempt {attempt + 1}/"
                        f"{total_attempts}"
                    )


                    time.sleep(
                        delay
                    )

                    continue


                # All retries failed.

                raise Exception(
                    "Qwen API Error 429: "
                    "The free Qwen model is temporarily "
                    "rate-limited by the upstream provider. "
                    "Please try again later."
                )


            # =================================================
            # AUTHENTICATION ERROR
            # =================================================

            if response.status_code in (
                401,
                403
            ):

                raise Exception(
                    f"Qwen authentication error "
                    f"{response.status_code}: "
                    "Check OPENROUTER_API_KEY."
                )


            # =================================================
            # MODEL NOT FOUND
            # =================================================

            if response.status_code == 404:

                raise Exception(
                    "Qwen model is unavailable or the "
                    f"model ID '{QWEN_MODEL}' is invalid."
                )


            # =================================================
            # SERVER ERROR
            # =================================================

            if response.status_code >= 500:

                if attempt < MAX_RETRIES:

                    delay = RETRY_DELAYS[
                        min(
                            attempt,
                            len(
                                RETRY_DELAYS
                            ) - 1
                        )
                    ]


                    print(
                        "Qwen provider server error "
                        f"({response.status_code}). "
                        f"Retrying in {delay} seconds..."
                    )


                    time.sleep(
                        delay
                    )

                    continue


            # =================================================
            # OTHER API ERRORS
            # =================================================

            raise Exception(
                f"Qwen API Error "
                f"{response.status_code}: "
                f"{response.text}"
            )


        # =====================================================
        # TIMEOUT
        # =====================================================

        except requests.exceptions.Timeout:

            if attempt < MAX_RETRIES:

                delay = RETRY_DELAYS[
                    min(
                        attempt,
                        len(
                            RETRY_DELAYS
                        ) - 1
                    )
                ]


                print(
                    "Qwen request timed out. "
                    f"Retrying in {delay} seconds..."
                )


                time.sleep(
                    delay
                )

                continue


            raise Exception(
                "Qwen request timed out after "
                "multiple attempts."
            )


        # =====================================================
        # NETWORK ERROR
        # =====================================================

        except requests.exceptions.ConnectionError:

            if attempt < MAX_RETRIES:

                delay = RETRY_DELAYS[
                    min(
                        attempt,
                        len(
                            RETRY_DELAYS
                        ) - 1
                    )
                ]


                print(
                    "Qwen connection error. "
                    f"Retrying in {delay} seconds..."
                )


                time.sleep(
                    delay
                )

                continue


            raise Exception(
                "Unable to connect to the "
                "Qwen/OpenRouter service."
            )


        # =====================================================
        # REQUEST ERROR
        # =====================================================

        except requests.exceptions.RequestException as error:

            raise Exception(
                f"Qwen network error: {error}"
            )


    # This normally cannot be reached.

    raise Exception(
        "Qwen request failed."
    )
