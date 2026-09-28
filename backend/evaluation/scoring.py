import re


def calculate_basic_scores(prompt: str, response: str):

    # Convert to lowercase
    prompt_lower = prompt.lower()
    response_lower = response.lower()

    # -----------------------------
    # 1. Relevance Score
    # -----------------------------

    prompt_words = set(
        re.findall(r"\b\w+\b", prompt_lower)
    )

    response_words = set(
        re.findall(r"\b\w+\b", response_lower)
    )

    if len(prompt_words) > 0:
        common_words = prompt_words.intersection(response_words)

        relevance = (
            len(common_words) / len(prompt_words)
        ) * 100

    else:
        relevance = 0

    relevance = min(relevance, 100)


    # -----------------------------
    # 2. Completeness Score
    # -----------------------------

    word_count = len(response.split())

    if word_count >= 150:
        completeness = 100

    elif word_count >= 100:
        completeness = 90

    elif word_count >= 50:
        completeness = 75

    elif word_count >= 25:
        completeness = 60

    else:
        completeness = 40


    # -----------------------------
    # 3. Clarity Score
    # -----------------------------

    sentences = re.split(
        r"[.!?]+",
        response
    )

    sentences = [
        sentence.strip()
        for sentence in sentences
        if sentence.strip()
    ]

    if sentences:
        average_sentence_length = (
            word_count / len(sentences)
        )
    else:
        average_sentence_length = word_count


    if 8 <= average_sentence_length <= 20:
        clarity = 100

    elif 5 <= average_sentence_length <= 25:
        clarity = 90

    elif average_sentence_length <= 30:
        clarity = 75

    else:
        clarity = 60


    return {
        "relevance": round(relevance, 2),
        "completeness": completeness,
        "clarity": clarity,
        "word_count": word_count
    }