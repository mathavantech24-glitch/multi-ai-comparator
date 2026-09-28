from services.deepseek_service import get_deepseek_response


try:

    print("Testing DeepSeek...")
    print()

    response = get_deepseek_response(
        "What is artificial intelligence? Explain in simple words."
    )

    print("DeepSeek is working!")
    print()
    print(response)

except Exception as e:

    print("DeepSeek Error:")
    print(e)