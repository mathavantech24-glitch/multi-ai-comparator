from services.vision_service import (
    get_vision_response,
)


IMAGE_PATH = "test_image.png"


try:
    print("Testing Vision AI...")
    print()

    result = get_vision_response(
        prompt=(
            "Describe this image clearly. "
            "If it contains text, also explain the text."
        ),
        image_path=IMAGE_PATH,
    )

    print("Vision AI is working!")
    print()

    print(
        "Actual model:",
        result["actual_model"],
    )

    print(
        "Provider:",
        result["provider"],
    )

    print()

    print("Response:")
    print(result["response"])


except Exception as error:
    print("Vision AI Error:")
    print(error)