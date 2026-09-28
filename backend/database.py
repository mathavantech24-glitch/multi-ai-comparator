# ============================================================
# MULTI AI RESPONSE COMPARATOR
# database.py
#
# MongoDB database connection
# ============================================================

import os

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import (
    ConnectionFailure,
    ServerSelectionTimeoutError,
)

# ============================================================
# LOAD .ENV
# ============================================================

load_dotenv()


# ============================================================
# ENVIRONMENT VARIABLES
# ============================================================

MONGODB_URL = os.getenv(
    "MONGODB_URL",
    "mongodb://127.0.0.1:27017",
)

DATABASE_NAME = os.getenv(
    "DATABASE_NAME",
    "multi_ai_comparator",
)


# ============================================================
# MONGODB CLIENT
# ============================================================

try:
    client = MongoClient(
        MONGODB_URL,

        # Stop waiting after 5 seconds if MongoDB is unavailable
        serverSelectionTimeoutMS=5000,

        # Timeout while connecting
        connectTimeoutMS=5000,

        # Timeout while reading/writing
        socketTimeoutMS=10000,
    )

    # ========================================================
    # TEST CONNECTION
    # ========================================================

    client.admin.command("ping")

    print("MongoDB connected successfully.")

except (
    ConnectionFailure,
    ServerSelectionTimeoutError,
) as error:

    print("MongoDB connection failed.")
    print(error)

    raise


# ============================================================
# DATABASE
# ============================================================

db = client[DATABASE_NAME]


# ============================================================
# COLLECTIONS
# ============================================================

users_collection = db["users"]

history_collection = db["history"]

uploads_collection = db["uploads"]


# ============================================================
# DATABASE STATUS
# ============================================================

def check_database_connection():
    """
    Check whether MongoDB is currently reachable.

    Returns:
        True  -> MongoDB connected
        False -> MongoDB unavailable
    """

    try:
        client.admin.command("ping")

        return True

    except Exception:
        return False


# ============================================================
# DATABASE INFORMATION
# ============================================================

def get_database_info():
    """
    Return basic MongoDB connection information.
    """

    connected = check_database_connection()

    return {
        "connected": connected,
        "database": DATABASE_NAME,
        "mongodb_url": MONGODB_URL,
    }


# ============================================================
# COLLECTION HELPERS
# ============================================================

def get_users_collection():
    """
    Return users collection.
    """

    return users_collection


def get_history_collection():
    """
    Return conversation history collection.
    """

    return history_collection


def get_uploads_collection():
    """
    Return uploaded file metadata collection.
    """

    return uploads_collection


# ============================================================
# INDEXES
# ============================================================

def create_indexes():
    """
    Create useful MongoDB indexes.

    MongoDB ignores creation if an equivalent index
    already exists.
    """

    try:

        # ----------------------------------------------------
        # USERS
        # ----------------------------------------------------

        users_collection.create_index(
            "email",
            unique=True,
        )

        # ----------------------------------------------------
        # HISTORY
        # ----------------------------------------------------

        history_collection.create_index(
            "user_id"
        )

        history_collection.create_index(
            [
                ("user_id", 1),
                ("created_at", -1),
            ]
        )

        # ----------------------------------------------------
        # UPLOADS
        # ----------------------------------------------------

        uploads_collection.create_index(
            "user_id"
        )

        uploads_collection.create_index(
            [
                ("user_id", 1),
                ("created_at", -1),
            ]
        )

        print("MongoDB indexes ready.")

    except Exception as error:

        print(
            "MongoDB index creation warning:",
            error,
        )


# ============================================================
# INITIALIZE INDEXES
# ============================================================

create_indexes()