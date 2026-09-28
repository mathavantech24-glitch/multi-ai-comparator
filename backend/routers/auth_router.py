from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from database import users_collection

from schemas import (
    UserRegister,
    UserLogin
)

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


def serialize_user(user):
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "role": user.get(
            "role",
            "user"
        )
    }


@router.post("/register")
def register(data: UserRegister):

    email = data.email.lower().strip()

    existing_user = users_collection.find_one(
        {
            "email": email
        }
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    user_document = {
        "name": data.name.strip(),
        "email": email,
        "password_hash": hash_password(
            data.password
        ),
        "role": "user",
        "created_at": datetime.now(
            timezone.utc
        )
    }

    result = users_collection.insert_one(
        user_document
    )

    user_document["_id"] = (
        result.inserted_id
    )

    return {
        "message":
            "Registration successful",
        "user":
            serialize_user(
                user_document
            )
    }


@router.post("/login")
def login(data: UserLogin):

    email = data.email.lower().strip()

    user = users_collection.find_one(
        {
            "email": email
        }
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not verify_password(
        data.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(
        str(user["_id"]),
        user.get(
            "role",
            "user"
        )
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(user)
    }


@router.get("/me")
def get_profile(
    current_user=Depends(
        get_current_user
    )
):
    return serialize_user(
        current_user
    )