from services.qwen_service import get_qwen_response


print("Testing Qwen...")
print()


try:

    response = get_qwen_response(
        "What is artificial intelligence? "
        "Explain it in simple words."
    )

    print("Qwen is working!")
    print()
    print(response)

except Exception as e:

    print("Qwen Error:")
    print(e)