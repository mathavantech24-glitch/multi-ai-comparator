# ============================================================
# MULTI AI RESPONSE COMPARATOR
# auth.py
#
# Authentication:
# - Local Registration
# - Email Verification
# - Resend Verification
# - Local Login
# - JWT Authentication
# - Forgot Password
# - Reset Password
# - Google / GitHub OAuth-compatible user structure
#
# FastAPI + MongoDB + JWT + bcrypt + Brevo
# ============================================================

import hashlib
import os
import re
import secrets

from datetime import datetime, timedelta, timezone

from bson import ObjectId
from dotenv import load_dotenv

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)

from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from jose import JWTError, jwt

from passlib.context import CryptContext

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
)

from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

# ============================================================
# EMAIL SERVICE
# ============================================================

from services.email_service import (
    send_password_reset_email,
    send_verification_email,
)


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()


MONGODB_URL = os.getenv(
    "MONGODB_URL",
    "mongodb://127.0.0.1:27017",
)


DATABASE_NAME = os.getenv(
    "DATABASE_NAME",
    "multi_ai_comparator",
)


SECRET_KEY = os.getenv(
    "JWT_SECRET_KEY",
    "change-this-development-secret-key",
)


FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173",
).rstrip("/")


ALGORITHM = "HS256"


# JWT lifetime = 24 hours
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24


# Password reset link = 15 minutes
PASSWORD_RESET_EXPIRE_MINUTES = 15


# Verification link = 30 minutes
EMAIL_VERIFICATION_EXPIRE_MINUTES = 30


# ============================================================
# DATABASE
# ============================================================

mongo_client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000,
)


database = mongo_client[
    DATABASE_NAME
]


users_collection = database[
    "users"
]


# ============================================================
# DATABASE INDEXES
# ============================================================

try:

    users_collection.create_index(
        "email",
        unique=True,
    )

except Exception as error:

    print(
        "Users index warning:",
        error,
    )


# ============================================================
# ROUTER
# ============================================================

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


# ============================================================
# SECURITY
# ============================================================

password_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


bearer_scheme = HTTPBearer(
    auto_error=False,
)


# ============================================================
# REQUEST MODELS
# ============================================================

class RegisterRequest(BaseModel):

    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
    )

    email: EmailStr

    password: str = Field(
        ...,
        min_length=8,
        max_length=72,
    )


class LoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        ...,
        min_length=1,
        max_length=72,
    )


class ForgotPasswordRequest(BaseModel):

    email: EmailStr


class ResetPasswordRequest(BaseModel):

    token: str = Field(
        ...,
        min_length=20,
        max_length=500,
    )

    new_password: str = Field(
        ...,
        min_length=8,
        max_length=72,
    )


class ResendVerificationRequest(BaseModel):

    email: EmailStr


# ============================================================
# DATE HELPER
# ============================================================

def utc_now():

    return datetime.now(
        timezone.utc
    )


def normalize_datetime(value):

    """
    MongoDB/PyMongo may return an existing datetime without
    tzinfo depending on configuration.

    Convert it to timezone-aware UTC before comparison.
    """

    if value is None:
        return None

    if value.tzinfo is None:

        return value.replace(
            tzinfo=timezone.utc
        )

    return value.astimezone(
        timezone.utc
    )


# ============================================================
# PASSWORD VALIDATION
# ============================================================

def validate_password(
    password: str,
) -> None:

    if len(password) < 8:

        raise ValueError(
            "Password must contain at least 8 characters."
        )


    if not re.search(
        r"[A-Z]",
        password,
    ):

        raise ValueError(
            "Password must contain at least one uppercase letter."
        )


    if not re.search(
        r"[a-z]",
        password,
    ):

        raise ValueError(
            "Password must contain at least one lowercase letter."
        )


    if not re.search(
        r"\d",
        password,
    ):

        raise ValueError(
            "Password must contain at least one number."
        )


    if not re.search(
        r"[^A-Za-z0-9]",
        password,
    ):

        raise ValueError(
            "Password must contain at least one special character."
        )


# ============================================================
# PASSWORD FUNCTIONS
# ============================================================

def hash_password(
    password: str,
) -> str:

    return password_context.hash(
        password
    )


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:

    if not hashed_password:

        return False

    try:

        return password_context.verify(
            plain_password,
            hashed_password,
        )

    except Exception:

        return False


# ============================================================
# GENERIC TOKEN HASH
# ============================================================

def hash_token(
    token: str,
) -> str:

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


# ============================================================
# EMAIL VERIFICATION TOKEN
# ============================================================

def generate_email_verification_token():

    raw_token = secrets.token_urlsafe(
        32
    )

    token_hash = hash_token(
        raw_token
    )

    expires_at = (
        utc_now()
        + timedelta(
            minutes=
                EMAIL_VERIFICATION_EXPIRE_MINUTES
        )
    )

    return (
        raw_token,
        token_hash,
        expires_at,
    )


# ============================================================
# PASSWORD RESET TOKEN
# ============================================================

def generate_password_reset_token():

    raw_token = secrets.token_urlsafe(
        32
    )

    token_hash = hash_token(
        raw_token
    )

    expires_at = (
        utc_now()
        + timedelta(
            minutes=
                PASSWORD_RESET_EXPIRE_MINUTES
        )
    )

    return (
        raw_token,
        token_hash,
        expires_at,
    )


# ============================================================
# JWT
# ============================================================

def create_access_token(
    user_id: str,
    role: str = "user",
):

    expires_at = (
        utc_now()
        + timedelta(
            minutes=
                ACCESS_TOKEN_EXPIRE_MINUTES
        )
    )


    payload = {

        "sub":
            user_id,

        "role":
            role,

        "exp":
            expires_at,
    }


    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


# ============================================================
# USER SERIALIZATION
# ============================================================

def serialize_user(
    user,
):

    if not user:

        return None


    return {

        "id":
            str(
                user["_id"]
            ),

        "name":
            user.get(
                "name",
                "",
            ),

        "email":
            user.get(
                "email",
                "",
            ),

        "role":
            user.get(
                "role",
                "user",
            ),

        "is_active":
            user.get(
                "is_active",
                True,
            ),

        "email_verified":
            user.get(
                "email_verified",
                False,
            ),

        "auth_provider":
            user.get(
                "auth_provider",
                "local",
            ),

        "avatar_url":
            user.get(
                "avatar_url",
            ),
    }


# ============================================================
# CURRENT USER
# ============================================================

async def get_current_user(
    credentials:
        HTTPAuthorizationCredentials
        = Depends(
            bearer_scheme
        ),
):

    if credentials is None:

        raise HTTPException(
            status_code=
                status.HTTP_401_UNAUTHORIZED,
            detail=
                "Authentication required.",
        )


    token = credentials.credentials


    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[
                ALGORITHM
            ],
        )


        user_id = payload.get(
            "sub"
        )


        if not user_id:

            raise HTTPException(
                status_code=
                    status.HTTP_401_UNAUTHORIZED,
                detail=
                    "Invalid authentication token.",
            )


        try:

            object_id = ObjectId(
                user_id
            )

        except Exception:

            raise HTTPException(
                status_code=
                    status.HTTP_401_UNAUTHORIZED,
                detail=
                    "Invalid authentication token.",
            )


        user = (
            users_collection.find_one(
                {
                    "_id":
                        object_id
                }
            )
        )


        if not user:

            raise HTTPException(
                status_code=
                    status.HTTP_401_UNAUTHORIZED,
                detail=
                    "User account not found.",
            )


        if not user.get(
            "is_active",
            True,
        ):

            raise HTTPException(
                status_code=403,
                detail=
                    "User account is disabled.",
            )


        return user


    except HTTPException:

        raise


    except JWTError:

        raise HTTPException(
            status_code=
                status.HTTP_401_UNAUTHORIZED,
            detail=
                "Invalid or expired authentication token.",
        )


# ============================================================
# REGISTER
# ============================================================

@router.post(
    "/register",
    summary="Register",
)
async def register(
    request: RegisterRequest,
):

    name = request.name.strip()

    email = (
        str(request.email)
        .lower()
        .strip()
    )


    if len(name) < 2:

        raise HTTPException(
            status_code=400,
            detail=
                "Name must contain at least 2 characters.",
        )


    # --------------------------------------------------------
    # CHECK EXISTING USER
    # --------------------------------------------------------

    existing_user = (
        users_collection.find_one(
            {
                "email":
                    email
            }
        )
    )


    if existing_user:

        if (
            existing_user.get(
                "auth_provider",
                "local",
            ) == "local"
            and not existing_user.get(
                "email_verified",
                False,
            )
        ):

            raise HTTPException(
                status_code=409,
                detail=(
                    "An account with this email already "
                    "exists but has not been verified. "
                    "Please verify your email or request "
                    "a new verification link."
                ),
            )


        raise HTTPException(
            status_code=409,
            detail=
                "An account with this email already exists.",
        )


    # --------------------------------------------------------
    # VALIDATE PASSWORD
    # --------------------------------------------------------

    try:

        validate_password(
            request.password
        )


        hashed_password = (
            hash_password(
                request.password
            )
        )


    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


    # --------------------------------------------------------
    # GENERATE EMAIL VERIFICATION TOKEN
    # --------------------------------------------------------

    (
        verification_token,
        verification_token_hash,
        verification_expires,
    ) = generate_email_verification_token()


    now = utc_now()


    # --------------------------------------------------------
    # CREATE USER
    # --------------------------------------------------------

    user_document = {

        "name":
            name,

        "email":
            email,

        "password":
            hashed_password,

        "auth_provider":
            "local",

        "provider_id":
            None,

        "avatar_url":
            None,

        "email_verified":
            False,

        "email_verified_at":
            None,

        "email_verification_token_hash":
            verification_token_hash,

        "email_verification_expires":
            verification_expires,

        "email_verification_sent_at":
            now,

        "role":
            "user",

        "is_active":
            True,

        "created_at":
            now,

        "updated_at":
            now,
    }


    # --------------------------------------------------------
    # INSERT USER
    # --------------------------------------------------------

    try:

        result = (
            users_collection.insert_one(
                user_document
            )
        )


    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail=
                "An account with this email already exists.",
        )


    user_document["_id"] = (
        result.inserted_id
    )


    # --------------------------------------------------------
    # CREATE VERIFICATION URL
    # --------------------------------------------------------

    verification_url = (
        f"{FRONTEND_URL}"
        f"/verify-email"
        f"?token={verification_token}"
    )


    # --------------------------------------------------------
    # SEND BREVO VERIFICATION EMAIL
    # --------------------------------------------------------

    try:

        send_verification_email(
            receiver_email=
                email,

            verification_url=
                verification_url,
        )


        print(
            f"Verification email sent to {email}"
        )


    except Exception as error:

        print(
            "Verification email error:",
            error,
        )


        raise HTTPException(
            status_code=500,
            detail=(
                "Account was created, but the verification "
                "email could not be sent. Please use "
                "Resend verification email."
            ),
        )


    # IMPORTANT:
    # No JWT is generated here.
    # User must verify email first.

    return {

        "message": (
            "Account created successfully. "
            "A verification link has been sent "
            "to your email address."
        ),

        "requires_email_verification":
            True,

        "email":
            email,
    }


# ============================================================
# VERIFY EMAIL
# ============================================================

@router.get(
    "/verify-email",
    summary="Verify Email",
)
async def verify_email(
    token: str = Query(
        ...,
        min_length=20,
    ),
):

    clean_token = token.strip()


    token_hash = hash_token(
        clean_token
    )


    # --------------------------------------------------------
    # FIND TOKEN
    # --------------------------------------------------------

    user = (
        users_collection.find_one(
            {
                "email_verification_token_hash":
                    token_hash
            }
        )
    )


    if not user:

        raise HTTPException(
            status_code=400,
            detail=(
                "Verification link is invalid "
                "or has already been used."
            ),
        )


    # --------------------------------------------------------
    # CHECK EXPIRATION
    # --------------------------------------------------------

    expires_at = normalize_datetime(
        user.get(
            "email_verification_expires"
        )
    )


    if (
        expires_at is None
        or expires_at <= utc_now()
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Verification link has expired. "
                "Please request a new verification email."
            ),
        )


    now = utc_now()


    # --------------------------------------------------------
    # VERIFY USER
    # --------------------------------------------------------

    users_collection.update_one(
        {
            "_id":
                user["_id"]
        },
        {
            "$set": {

                "email_verified":
                    True,

                "email_verified_at":
                    now,

                "updated_at":
                    now,
            },

            "$unset": {

                "email_verification_token_hash":
                    "",

                "email_verification_expires":
                    "",

                "email_verification_sent_at":
                    "",
            },
        },
    )


    return {

        "message":
            "Email verified successfully. You can now sign in.",

        "verified":
            True,
    }


# ============================================================
# RESEND VERIFICATION EMAIL
# ============================================================

@router.post(
    "/resend-verification",
    summary="Resend Verification Email",
)
async def resend_verification(
    request:
        ResendVerificationRequest,
):

    email = (
        str(request.email)
        .lower()
        .strip()
    )


    generic_message = (
        "If an unverified account exists for this email, "
        "a new verification link has been sent."
    )


    user = (
        users_collection.find_one(
            {
                "email":
                    email
            }
        )
    )


    # Do not reveal account existence

    if not user:

        return {
            "message":
                generic_message
        }


    # OAuth users don't require this local flow

    if user.get(
        "auth_provider",
        "local",
    ) != "local":

        return {
            "message":
                generic_message
        }


    # Already verified

    if user.get(
        "email_verified",
        False,
    ):

        return {
            "message":
                generic_message
        }


    # --------------------------------------------------------
    # OPTIONAL BASIC RESEND COOLDOWN
    # --------------------------------------------------------

    previous_sent_at = normalize_datetime(
        user.get(
            "email_verification_sent_at"
        )
    )


    if previous_sent_at:

        seconds_since_last_email = (
            utc_now()
            - previous_sent_at
        ).total_seconds()


        if seconds_since_last_email < 60:

            raise HTTPException(
                status_code=429,
                detail=(
                    "Please wait before requesting "
                    "another verification email."
                ),
            )


    # --------------------------------------------------------
    # NEW TOKEN
    # --------------------------------------------------------

    (
        verification_token,
        verification_token_hash,
        verification_expires,
    ) = generate_email_verification_token()


    now = utc_now()


    # --------------------------------------------------------
    # SAVE NEW TOKEN HASH
    # --------------------------------------------------------

    users_collection.update_one(
        {
            "_id":
                user["_id"]
        },
        {
            "$set": {

                "email_verification_token_hash":
                    verification_token_hash,

                "email_verification_expires":
                    verification_expires,

                "email_verification_sent_at":
                    now,

                "updated_at":
                    now,
            }
        },
    )


    verification_url = (
        f"{FRONTEND_URL}"
        f"/verify-email"
        f"?token={verification_token}"
    )


    # --------------------------------------------------------
    # SEND EMAIL
    # --------------------------------------------------------

    try:

        send_verification_email(
            receiver_email=
                email,

            verification_url=
                verification_url,
        )


    except Exception as error:

        print(
            "Resend verification error:",
            error,
        )


        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to send verification email. "
                "Please try again later."
            ),
        )


    return {

        "message":
            generic_message
    }


# ============================================================
# LOGIN
# ============================================================

@router.post(
    "/login",
    summary="Login",
)
async def login(
    request: LoginRequest,
):

    email = (
        str(request.email)
        .lower()
        .strip()
    )


    # --------------------------------------------------------
    # FIND USER
    # --------------------------------------------------------

    user = (
        users_collection.find_one(
            {
                "email":
                    email
            }
        )
    )


    if not user:

        raise HTTPException(
            status_code=
                status.HTTP_401_UNAUTHORIZED,

            detail=
                "Invalid email or password",
        )


    # --------------------------------------------------------
    # LOCAL LOGIN ONLY
    # --------------------------------------------------------

    auth_provider = user.get(
        "auth_provider",
        "local",
    )


    if auth_provider != "local":

        raise HTTPException(
            status_code=400,
            detail=(
                f"This account uses {auth_provider} login. "
                f"Please continue with {auth_provider.title()}."
            ),
        )


    # --------------------------------------------------------
    # VERIFY PASSWORD
    # --------------------------------------------------------

    if not verify_password(
        request.password,
        user.get(
            "password",
            "",
        ),
    ):

        raise HTTPException(
            status_code=
                status.HTTP_401_UNAUTHORIZED,

            detail=
                "Invalid email or password",
        )


    # --------------------------------------------------------
    # ACTIVE ACCOUNT
    # --------------------------------------------------------

    if not user.get(
        "is_active",
        True,
    ):

        raise HTTPException(
            status_code=403,
            detail=
                "User account is disabled.",
        )


    # --------------------------------------------------------
    # EMAIL MUST BE VERIFIED
    # --------------------------------------------------------

    if not user.get(
        "email_verified",
        False,
    ):

        raise HTTPException(
            status_code=403,

            detail={

                "code":
                    "email_not_verified",

                "message":
                    "Please verify your email address before signing in.",

                "email":
                    email,
            },
        )


    # --------------------------------------------------------
    # CREATE JWT
    # --------------------------------------------------------

    access_token = (
        create_access_token(

            str(
                user["_id"]
            ),

            user.get(
                "role",
                "user",
            ),
        )
    )


    return {

        "access_token":
            access_token,

        "token_type":
            "bearer",

        "user":
            serialize_user(
                user
            ),
    }


# ============================================================
# FORGOT PASSWORD
# ============================================================

@router.post(
    "/forgot-password",
    summary="Forgot Password",
)
async def forgot_password(
    request:
        ForgotPasswordRequest,
):

    email = (
        str(request.email)
        .lower()
        .strip()
    )


    generic_message = (
        "If an account exists for this email, "
        "a password reset link has been sent. "
        "Please check your inbox and spam folder."
    )


    # --------------------------------------------------------
    # FIND USER
    # --------------------------------------------------------

    user = (
        users_collection.find_one(
            {
                "email":
                    email
            }
        )
    )


    if not user:

        return {
            "message":
                generic_message
        }


    # OAuth-only account

    if user.get(
        "auth_provider",
        "local",
    ) != "local":

        return {
            "message":
                generic_message
        }


    # --------------------------------------------------------
    # CREATE RESET TOKEN
    # --------------------------------------------------------

    (
        reset_token,
        reset_token_hash,
        expires_at,
    ) = generate_password_reset_token()


    now = utc_now()


    # --------------------------------------------------------
    # SAVE HASHED TOKEN
    # --------------------------------------------------------

    users_collection.update_one(
        {
            "_id":
                user["_id"]
        },
        {
            "$set": {

                "password_reset_token_hash":
                    reset_token_hash,

                "password_reset_expires":
                    expires_at,

                "password_reset_requested_at":
                    now,

                "updated_at":
                    now,
            },

            # Remove token used by the older version
            "$unset": {
                "password_reset_token":
                    "",
            },
        },
    )


    # --------------------------------------------------------
    # RESET URL
    # --------------------------------------------------------

    reset_url = (
        f"{FRONTEND_URL}"
        f"/reset-password"
        f"?token={reset_token}"
    )


    # --------------------------------------------------------
    # BREVO EMAIL
    # --------------------------------------------------------

    try:

        send_password_reset_email(

            receiver_email=
                email,

            reset_url=
                reset_url,
        )


        print(
            f"Password reset email sent to {email}"
        )


    except Exception as error:

        print(
            "Password reset email error:",
            error,
        )


        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to send password reset email. "
                "Please try again later."
            ),
        )


    return {

        "message":
            generic_message
    }


# ============================================================
# RESET PASSWORD
# ============================================================

@router.post(
    "/reset-password",
    summary="Reset Password",
)
async def reset_password(
    request:
        ResetPasswordRequest,
):

    reset_token = (
        request.token.strip()
    )


    reset_token_hash = (
        hash_token(
            reset_token
        )
    )


    # --------------------------------------------------------
    # FIND USER
    # --------------------------------------------------------

    user = (
        users_collection.find_one(
            {
                "password_reset_token_hash":
                    reset_token_hash
            }
        )
    )


    if not user:

        raise HTTPException(
            status_code=400,
            detail=(
                "Password reset link is invalid "
                "or has already been used."
            ),
        )


    # --------------------------------------------------------
    # CHECK EXPIRATION
    # --------------------------------------------------------

    expires_at = normalize_datetime(
        user.get(
            "password_reset_expires"
        )
    )


    if (
        expires_at is None
        or expires_at <= utc_now()
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Password reset link has expired. "
                "Please request a new link."
            ),
        )


    # --------------------------------------------------------
    # VALIDATE NEW PASSWORD
    # --------------------------------------------------------

    try:

        validate_password(
            request.new_password
        )


        new_hashed_password = (
            hash_password(
                request.new_password
            )
        )


    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


    # --------------------------------------------------------
    # UPDATE PASSWORD
    # --------------------------------------------------------

    users_collection.update_one(
        {
            "_id":
                user["_id"]
        },
        {
            "$set": {

                "password":
                    new_hashed_password,

                "password_changed_at":
                    utc_now(),

                "updated_at":
                    utc_now(),
            },

            "$unset": {

                "password_reset_token_hash":
                    "",

                "password_reset_token":
                    "",

                "password_reset_expires":
                    "",

                "password_reset_requested_at":
                    "",
            },
        },
    )


    return {

        "message":
            "Password updated successfully. You can now sign in."
    }


# ============================================================
# CURRENT USER
# ============================================================

@router.get(
    "/me",
    summary="Current User",
)
async def current_user(
    user=Depends(
        get_current_user
    ),
):

    return serialize_user(
        user
    )


# ============================================================
# OAUTH USER HELPER
# ============================================================
#
# Your Google/GitHub OAuth callbacks can call this function.
#
# OAuth providers already validate ownership of the account,
# so OAuth users are stored as email_verified=True.
#
# ============================================================

def find_or_create_oauth_user(
    provider: str,
    provider_id: str,
    email: str,
    name: str,
    avatar_url=None,
):

    provider = (
        provider
        .lower()
        .strip()
    )


    email = (
        email
        .lower()
        .strip()
    )


    # --------------------------------------------------------
    # LOOK FOR PROVIDER ACCOUNT
    # --------------------------------------------------------

    user = (
        users_collection.find_one(
            {
                "auth_provider":
                    provider,

                "provider_id":
                    str(provider_id),
            }
        )
    )


    if user:

        users_collection.update_one(
            {
                "_id":
                    user["_id"]
            },
            {
                "$set": {

                    "name":
                        name,

                    "email_verified":
                        True,

                    "avatar_url":
                        avatar_url,

                    "updated_at":
                        utc_now(),
                }
            },
        )


        return (
            users_collection.find_one(
                {
                    "_id":
                        user["_id"]
                }
            )
        )


    # --------------------------------------------------------
    # CHECK SAME EMAIL
    # --------------------------------------------------------

    existing_user = (
        users_collection.find_one(
            {
                "email":
                    email
            }
        )
    )


    if existing_user:

        existing_provider = (
            existing_user.get(
                "auth_provider",
                "local",
            )
        )


        # ----------------------------------------------------
        # LOCAL ACCOUNT ALREADY EXISTS
        # ----------------------------------------------------

        if existing_provider == "local":

            # Don't silently replace the local authentication
            # method. Mark email verified because OAuth has
            # confirmed control of the email, but preserve the
            # local account.

            users_collection.update_one(
                {
                    "_id":
                        existing_user["_id"]
                },
                {
                    "$set": {

                        "email_verified":
                            True,

                        "email_verified_at":
                            utc_now(),

                        "updated_at":
                            utc_now(),
                    }
                },
            )


            return (
                users_collection.find_one(
                    {
                        "_id":
                            existing_user["_id"]
                    }
                )
            )


        # Another OAuth provider already owns this email.

        return existing_user


    # --------------------------------------------------------
    # CREATE NEW OAUTH USER
    # --------------------------------------------------------

    now = utc_now()


    user_document = {

        "name":
            name,

        "email":
            email,

        "password":
            None,

        "auth_provider":
            provider,

        "provider_id":
            str(provider_id),

        "avatar_url":
            avatar_url,

        "email_verified":
            True,

        "email_verified_at":
            now,

        "role":
            "user",

        "is_active":
            True,

        "created_at":
            now,

        "updated_at":
            now,
    }


    try:

        result = (
            users_collection.insert_one(
                user_document
            )
        )


    except DuplicateKeyError:

        return (
            users_collection.find_one(
                {
                    "email":
                        email
                }
            )
        )


    user_document["_id"] = (
        result.inserted_id
    )


    return user_document

# ============================================================
# GOOGLE / GITHUB OAUTH ROUTES
# ============================================================
# These routes extend the local/Brevo authentication above.
# OAuth state is intentionally in-memory for this local development app.
# For multi-worker/production deployment, store state in Redis/database
# or use a signed/encrypted state mechanism.

import requests
from urllib.parse import urlencode
from fastapi.responses import RedirectResponse

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "").strip()
GOOGLE_REDIRECT_URI = os.getenv(
    "GOOGLE_REDIRECT_URI",
    "http://127.0.0.1:8000/auth/google/callback",
).strip()

GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "").strip()
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "").strip()
GITHUB_REDIRECT_URI = os.getenv(
    "GITHUB_REDIRECT_URI",
    "http://127.0.0.1:8000/auth/github/callback",
).strip()

OAUTH_STATE_EXPIRE_MINUTES = 10
_oauth_states = {}


def _oauth_error_redirect(provider: str, code: str):
    return RedirectResponse(
        url=f"{FRONTEND_URL}/login?{urlencode({'oauth_error': f'{provider}_{code}'})}"
    )


def _create_oauth_state(provider: str) -> str:
    now = utc_now()
    # Opportunistically remove expired state entries.
    expired = []
    for key, value in _oauth_states.items():
        created_at = normalize_datetime(value.get("created_at"))
        if created_at is None or now - created_at > timedelta(minutes=OAUTH_STATE_EXPIRE_MINUTES):
            expired.append(key)
    for key in expired:
        _oauth_states.pop(key, None)

    state_value = secrets.token_urlsafe(32)
    _oauth_states[state_value] = {
        "provider": provider,
        "created_at": now,
    }
    return state_value


def _consume_oauth_state(state_value: str, provider: str) -> bool:
    if not state_value:
        return False
    state_data = _oauth_states.pop(state_value, None)
    if not state_data or state_data.get("provider") != provider:
        return False
    created_at = normalize_datetime(state_data.get("created_at"))
    if created_at is None:
        return False
    return utc_now() - created_at <= timedelta(minutes=OAUTH_STATE_EXPIRE_MINUTES)


def _oauth_success_redirect(user, provider: str):
    access_token = create_access_token(
        str(user["_id"]),
        user.get("role", "user"),
    )
    query = urlencode({
        "token": access_token,
        "provider": provider,
    })
    return RedirectResponse(
        url=f"{FRONTEND_URL}/oauth/callback?{query}"
    )


# ============================================================
# GOOGLE OAUTH
# ============================================================

@router.get("/google", summary="Continue with Google")
async def google_login():
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth is not configured on the server.",
        )

    state_value = _create_oauth_state("google")
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state_value,
        "access_type": "online",
        "prompt": "select_account",
    }
    return RedirectResponse(
        url="https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)
    )


@router.get("/google/callback", summary="Google OAuth Callback")
async def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
):
    if error:
        return _oauth_error_redirect("google", "cancelled")

    if not code or not state:
        return _oauth_error_redirect("google", "invalid_response")

    if not _consume_oauth_state(state, "google"):
        return _oauth_error_redirect("google", "invalid_state")

    try:
        token_response = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
            timeout=15,
        )

        if not token_response.ok:
            print("Google token exchange error:", token_response.text)
            return _oauth_error_redirect("google", "failed")

        provider_access_token = token_response.json().get("access_token")
        if not provider_access_token:
            return _oauth_error_redirect("google", "failed")

        profile_response = requests.get(
            "https://openidconnect.googleapis.com/v1/userinfo",
            headers={"Authorization": f"Bearer {provider_access_token}"},
            timeout=15,
        )

        if not profile_response.ok:
            print("Google userinfo error:", profile_response.text)
            return _oauth_error_redirect("google", "failed")

        profile = profile_response.json()
        provider_id = profile.get("sub")
        email = (profile.get("email") or "").strip().lower()
        email_verified = profile.get("email_verified") is True
        name = (profile.get("name") or email or "Google User").strip()
        avatar_url = profile.get("picture")

        if not provider_id or not email or not email_verified:
            return _oauth_error_redirect("google", "invalid_response")

        user = find_or_create_oauth_user(
            provider="google",
            provider_id=str(provider_id),
            email=email,
            name=name,
            avatar_url=avatar_url,
        )

        if not user or not user.get("is_active", True):
            return _oauth_error_redirect("google", "failed")

        return _oauth_success_redirect(user, "google")

    except requests.RequestException as exc:
        print("Google OAuth network error:", exc)
        return _oauth_error_redirect("google", "failed")
    except Exception as exc:
        print("Google OAuth error:", exc)
        return _oauth_error_redirect("google", "failed")


# ============================================================
# GITHUB OAUTH
# ============================================================

@router.get("/github", summary="Continue with GitHub")
async def github_login():
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="GitHub OAuth is not configured on the server.",
        )

    state_value = _create_oauth_state("github")
    params = {
        "client_id": GITHUB_CLIENT_ID,
        "redirect_uri": GITHUB_REDIRECT_URI,
        "scope": "read:user user:email",
        "state": state_value,
    }
    return RedirectResponse(
        url="https://github.com/login/oauth/authorize?" + urlencode(params)
    )


@router.get("/github/callback", summary="GitHub OAuth Callback")
async def github_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
):
    if error:
        return _oauth_error_redirect("github", "cancelled")

    if not code or not state:
        return _oauth_error_redirect("github", "invalid_response")

    if not _consume_oauth_state(state, "github"):
        return _oauth_error_redirect("github", "invalid_state")

    try:
        token_response = requests.post(
            "https://github.com/login/oauth/access_token",
            headers={
                "Accept": "application/json",
                "User-Agent": "Multi-AI-Response-Comparator",
            },
            data={
                "client_id": GITHUB_CLIENT_ID,
                "client_secret": GITHUB_CLIENT_SECRET,
                "code": code,
                "redirect_uri": GITHUB_REDIRECT_URI,
            },
            timeout=15,
        )

        if not token_response.ok:
            print("GitHub token exchange error:", token_response.text)
            return _oauth_error_redirect("github", "failed")

        token_data = token_response.json()
        provider_access_token = token_data.get("access_token")
        if not provider_access_token:
            print("GitHub token response:", token_data)
            return _oauth_error_redirect("github", "failed")

        github_headers = {
            "Authorization": f"Bearer {provider_access_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "Multi-AI-Response-Comparator",
        }

        profile_response = requests.get(
            "https://api.github.com/user",
            headers=github_headers,
            timeout=15,
        )
        if not profile_response.ok:
            print("GitHub profile error:", profile_response.text)
            return _oauth_error_redirect("github", "failed")

        profile = profile_response.json()
        provider_id = profile.get("id")
        name = (
            profile.get("name")
            or profile.get("login")
            or "GitHub User"
        ).strip()
        avatar_url = profile.get("avatar_url")

        emails_response = requests.get(
            "https://api.github.com/user/emails",
            headers=github_headers,
            timeout=15,
        )
        if not emails_response.ok:
            print("GitHub email error:", emails_response.text)
            return _oauth_error_redirect("github", "invalid_response")

        emails = emails_response.json()
        email = None

        # Prefer a verified primary email.
        for item in emails:
            if item.get("primary") and item.get("verified") and item.get("email"):
                email = item["email"].strip().lower()
                break

        # Otherwise accept another verified email owned by the GitHub account.
        if not email:
            for item in emails:
                if item.get("verified") and item.get("email"):
                    email = item["email"].strip().lower()
                    break

        if not provider_id or not email:
            return _oauth_error_redirect("github", "invalid_response")

        user = find_or_create_oauth_user(
            provider="github",
            provider_id=str(provider_id),
            email=email,
            name=name,
            avatar_url=avatar_url,
        )

        if not user or not user.get("is_active", True):
            return _oauth_error_redirect("github", "failed")

        return _oauth_success_redirect(user, "github")

    except requests.RequestException as exc:
        print("GitHub OAuth network error:", exc)
        return _oauth_error_redirect("github", "failed")
    except Exception as exc:
        print("GitHub OAuth error:", exc)
        return _oauth_error_redirect("github", "failed")
