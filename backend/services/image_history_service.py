"""
Image History Service
=====================

Stores metadata for AI-generated images in MongoDB.

Each image belongs to one authenticated user.

Collection:
    image_generations
"""

from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId


# ============================================================
# COLLECTION NAME
# ============================================================

IMAGE_HISTORY_COLLECTION = "image_generations"


# ============================================================
# DATETIME
# ============================================================

def utc_now():
    return datetime.now(
        timezone.utc
    )


# ============================================================
# OBJECT ID
# ============================================================

def object_id_to_string(
    value,
):
    if isinstance(
        value,
        ObjectId,
    ):
        return str(value)

    return value


# ============================================================
# SERIALIZE IMAGE DOCUMENT
# ============================================================

def serialize_image(
    document: dict,
):
    if not document:
        return None

    result = dict(document)

    if "_id" in result:
        result["id"] = (
            object_id_to_string(
                result["_id"]
            )
        )

        del result["_id"]

    created_at = result.get(
        "created_at"
    )

    if isinstance(
        created_at,
        datetime,
    ):
        result["created_at"] = (
            created_at.isoformat()
        )

    return result


# ============================================================
# SAVE IMAGE HISTORY
# ============================================================

async def save_image_history(
    database,
    user_id: str,
    prompt: str,
    image_url: str,
    style: str = "realistic",
    aspect_ratio: str = "1:1",
    model: Optional[str] = None,
    provider: Optional[str] = None,
    generation_time: Optional[float] = None,
    width: Optional[int] = None,
    height: Optional[int] = None,
):
    """
    Save one generated image record.
    """

    if database is None:
        raise RuntimeError(
            "Database is not available."
        )

    if not user_id:
        raise ValueError(
            "user_id is required."
        )

    if not prompt:
        raise ValueError(
            "prompt is required."
        )

    if not image_url:
        raise ValueError(
            "image_url is required."
        )

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    document = {
        "user_id": str(
            user_id
        ),

        "prompt": (
            prompt.strip()
        ),

        "image_url": (
            image_url
        ),

        "style": (
            style or "realistic"
        ),

        "aspect_ratio": (
            aspect_ratio or "1:1"
        ),

        "model": model,

        "provider": provider,

        "generation_time": (
            generation_time
        ),

        "width": width,

        "height": height,

        "created_at": (
            utc_now()
        ),
    }

    result = (
        await collection.insert_one(
            document
        )
    )

    document["_id"] = (
        result.inserted_id
    )

    return serialize_image(
        document
    )


# ============================================================
# GET USER IMAGE HISTORY
# ============================================================

async def get_image_history(
    database,
    user_id: str,
    limit: int = 50,
    skip: int = 0,
):
    """
    Return generated images belonging only to one user.
    """

    if database is None:
        raise RuntimeError(
            "Database is not available."
        )

    limit = max(
        1,
        min(
            int(limit),
            100,
        ),
    )

    skip = max(
        0,
        int(skip),
    )

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    cursor = (
        collection
        .find(
            {
                "user_id": str(
                    user_id
                )
            }
        )
        .sort(
            "created_at",
            -1,
        )
        .skip(
            skip
        )
        .limit(
            limit
        )
    )

    images = []

    async for document in cursor:
        images.append(
            serialize_image(
                document
            )
        )

    return images


# ============================================================
# GET SINGLE IMAGE
# ============================================================

async def get_image_by_id(
    database,
    user_id: str,
    image_id: str,
):
    """
    Get one image only when it belongs to the current user.
    """

    if database is None:
        raise RuntimeError(
            "Database is not available."
        )

    try:
        object_id = ObjectId(
            image_id
        )

    except Exception:
        return None

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    document = (
        await collection.find_one(
            {
                "_id": object_id,

                "user_id": str(
                    user_id
                ),
            }
        )
    )

    return serialize_image(
        document
    )


# ============================================================
# DELETE IMAGE
# ============================================================

async def delete_image_history(
    database,
    user_id: str,
    image_id: str,
):
    """
    Delete an image-history record only when it belongs
    to the authenticated user.
    """

    if database is None:
        raise RuntimeError(
            "Database is not available."
        )

    try:
        object_id = ObjectId(
            image_id
        )

    except Exception:
        return False

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    result = (
        await collection.delete_one(
            {
                "_id": object_id,

                "user_id": str(
                    user_id
                ),
            }
        )
    )

    return (
        result.deleted_count == 1
    )


# ============================================================
# COUNT USER IMAGES
# ============================================================

async def count_user_images(
    database,
    user_id: str,
):
    if database is None:
        return 0

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    return await (
        collection.count_documents(
            {
                "user_id": str(
                    user_id
                )
            }
        )
    )


# ============================================================
# CLEAR USER IMAGE HISTORY
# ============================================================

async def clear_image_history(
    database,
    user_id: str,
):
    """
    Delete all generated-image history belonging to one user.
    """

    if database is None:
        raise RuntimeError(
            "Database is not available."
        )

    collection = database[
        IMAGE_HISTORY_COLLECTION
    ]

    result = (
        await collection.delete_many(
            {
                "user_id": str(
                    user_id
                )
            }
        )
    )

    return result.deleted_count