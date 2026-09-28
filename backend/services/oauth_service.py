# ============================================================
# MULTI AI RESPONSE COMPARATOR
# oauth_service.py
#
# Google OAuth + GitHub OAuth Service
# ============================================================

import os

import requests

from dotenv import load_dotenv


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()


# ============================================================
# GOOGLE CONFIGURATION
# ============================================================

GOOGLE_CLIENT_ID = os.getenv(
    "GOOGLE_CLIENT_ID"
)

GOOGLE_CLIENT_SECRET = os.getenv(
    "GOOGLE_CLIENT_SECRET"
)

GOOGLE_REDIRECT_URI = os.getenv(
    "GOOGLE_REDIRECT_URI",
    "http://localhost:8000/auth/google/callback",
)


GOOGLE_AUTH_URL = (
    "https://accounts.google.com/o/oauth2/v2/auth"
)

GOOGLE_TOKEN_URL = (
    "https://oauth2.googleapis.com/token"
)

GOOGLE_USERINFO_URL = (
    "https://openidconnect.googleapis.com/v1/userinfo"
)


# ============================================================
# GITHUB CONFIGURATION
# ============================================================

GITHUB_CLIENT_ID = os.getenv(
    "GITHUB_CLIENT_ID"
)

GITHUB_CLIENT_SECRET = os.getenv(
    "GITHUB_CLIENT_SECRET"
)

GITHUB_REDIRECT_URI = os.getenv(
    "GITHUB_REDIRECT_URI",
    "http://localhost:8000/auth/github/callback",
)


GITHUB_AUTH_URL = (
    "https://github.com/login/oauth/authorize"
)

GITHUB_TOKEN_URL = (
    "https://github.com/login/oauth/access_token"
)

GITHUB_USER_URL = (
    "https://api.github.com/user"
)

GITHUB_EMAILS_URL = (
    "https://api.github.com/user/emails"
)


# ============================================================
# GOOGLE
# GENERATE AUTHORIZATION URL
# ============================================================

def get_google_authorization_url(
    state: str,
) -> str:

    if not GOOGLE_CLIENT_ID:

        raise RuntimeError(
            "GOOGLE_CLIENT_ID is not configured."
        )


    params = {
        "client_id":
            GOOGLE_CLIENT_ID,

        "redirect_uri":
            GOOGLE_REDIRECT_URI,

        "response_type":
            "code",

        "scope":
            "openid email profile",

        "state":
            state,

        "access_type":
            "online",

        "prompt":
            "select_account",
    }


    request = requests.Request(
        method="GET",
        url=GOOGLE_AUTH_URL,
        params=params,
    )


    prepared = request.prepare()


    return prepared.url


# ============================================================
# GOOGLE
# EXCHANGE AUTHORIZATION CODE
# ============================================================

def exchange_google_code(
    code: str,
) -> dict:

    if not GOOGLE_CLIENT_ID:

        raise RuntimeError(
            "GOOGLE_CLIENT_ID is not configured."
        )


    if not GOOGLE_CLIENT_SECRET:

        raise RuntimeError(
            "GOOGLE_CLIENT_SECRET is not configured."
        )


    payload = {
        "code":
            code,

        "client_id":
            GOOGLE_CLIENT_ID,

        "client_secret":
            GOOGLE_CLIENT_SECRET,

        "redirect_uri":
            GOOGLE_REDIRECT_URI,

        "grant_type":
            "authorization_code",
    }


    response = requests.post(
        GOOGLE_TOKEN_URL,
        data=payload,
        timeout=20,
    )


    if not response.ok:

        raise RuntimeError(
            "Google token exchange failed: "
            f"{response.status_code} "
            f"{response.text}"
        )


    data = response.json()


    access_token = data.get(
        "access_token"
    )


    if not access_token:

        raise RuntimeError(
            "Google did not return an access token."
        )


    return data


# ============================================================
# GOOGLE
# GET USER INFORMATION
# ============================================================

def get_google_user(
    access_token: str,
) -> dict:

    headers = {
        "Authorization":
            f"Bearer {access_token}",
    }


    response = requests.get(
        GOOGLE_USERINFO_URL,
        headers=headers,
        timeout=20,
    )


    if not response.ok:

        raise RuntimeError(
            "Unable to retrieve Google user information: "
            f"{response.status_code} "
            f"{response.text}"
        )


    data = response.json()


    # --------------------------------------------------------
    # VALIDATE REQUIRED INFORMATION
    # --------------------------------------------------------

    google_id = data.get(
        "sub"
    )

    email = data.get(
        "email"
    )


    if not google_id:

        raise RuntimeError(
            "Google account ID was not returned."
        )


    if not email:

        raise RuntimeError(
            "Google account email was not returned."
        )


    # --------------------------------------------------------
    # REQUIRE VERIFIED EMAIL
    # --------------------------------------------------------

    if data.get("email_verified") is not True:

        raise RuntimeError(
            "Google account email is not verified."
        )


    return {
        "provider":
            "google",

        "provider_id":
            str(google_id),

        "name":
            data.get(
                "name",
                email.split("@")[0],
            ),

        "email":
            email.lower().strip(),

        "avatar_url":
            data.get(
                "picture"
            ),
    }


# ============================================================
# GOOGLE
# COMPLETE OAUTH PROFILE
# ============================================================

def authenticate_google(
    code: str,
) -> dict:

    token_data = (
        exchange_google_code(
            code
        )
    )


    access_token = (
        token_data.get(
            "access_token"
        )
    )


    return get_google_user(
        access_token
    )


# ============================================================
# GITHUB
# GENERATE AUTHORIZATION URL
# ============================================================

def get_github_authorization_url(
    state: str,
) -> str:

    if not GITHUB_CLIENT_ID:

        raise RuntimeError(
            "GITHUB_CLIENT_ID is not configured."
        )


    params = {
        "client_id":
            GITHUB_CLIENT_ID,

        "redirect_uri":
            GITHUB_REDIRECT_URI,

        "scope":
            "read:user user:email",

        "state":
            state,
    }


    request = requests.Request(
        method="GET",
        url=GITHUB_AUTH_URL,
        params=params,
    )


    prepared = request.prepare()


    return prepared.url


# ============================================================
# GITHUB
# EXCHANGE AUTHORIZATION CODE
# ============================================================

def exchange_github_code(
    code: str,
) -> dict:

    if not GITHUB_CLIENT_ID:

        raise RuntimeError(
            "GITHUB_CLIENT_ID is not configured."
        )


    if not GITHUB_CLIENT_SECRET:

        raise RuntimeError(
            "GITHUB_CLIENT_SECRET is not configured."
        )


    payload = {
        "client_id":
            GITHUB_CLIENT_ID,

        "client_secret":
            GITHUB_CLIENT_SECRET,

        "code":
            code,

        "redirect_uri":
            GITHUB_REDIRECT_URI,
    }


    headers = {
        "Accept":
            "application/json",
    }


    response = requests.post(
        GITHUB_TOKEN_URL,
        data=payload,
        headers=headers,
        timeout=20,
    )


    if not response.ok:

        raise RuntimeError(
            "GitHub token exchange failed: "
            f"{response.status_code} "
            f"{response.text}"
        )


    data = response.json()


    if data.get("error"):

        raise RuntimeError(
            "GitHub OAuth error: "
            f"{data.get('error_description', data['error'])}"
        )


    access_token = data.get(
        "access_token"
    )


    if not access_token:

        raise RuntimeError(
            "GitHub did not return an access token."
        )


    return data


# ============================================================
# GITHUB
# GET BASIC USER PROFILE
# ============================================================

def get_github_profile(
    access_token: str,
) -> dict:

    headers = {
        "Authorization":
            f"Bearer {access_token}",

        "Accept":
            "application/vnd.github+json",

        "X-GitHub-Api-Version":
            "2022-11-28",
    }


    response = requests.get(
        GITHUB_USER_URL,
        headers=headers,
        timeout=20,
    )


    if not response.ok:

        raise RuntimeError(
            "Unable to retrieve GitHub profile: "
            f"{response.status_code} "
            f"{response.text}"
        )


    return response.json()


# ============================================================
# GITHUB
# GET VERIFIED EMAIL
# ============================================================

def get_github_email(
    access_token: str,
    profile: dict,
) -> str:

    # --------------------------------------------------------
    # PROFILE MAY ALREADY CONTAIN EMAIL
    # --------------------------------------------------------

    profile_email = profile.get(
        "email"
    )


    if profile_email:

        return (
            profile_email
            .lower()
            .strip()
        )


    # --------------------------------------------------------
    # OTHERWISE REQUEST /USER/EMAILS
    # --------------------------------------------------------

    headers = {
        "Authorization":
            f"Bearer {access_token}",

        "Accept":
            "application/vnd.github+json",

        "X-GitHub-Api-Version":
            "2022-11-28",
    }


    response = requests.get(
        GITHUB_EMAILS_URL,
        headers=headers,
        timeout=20,
    )


    if not response.ok:

        raise RuntimeError(
            "Unable to retrieve GitHub email: "
            f"{response.status_code} "
            f"{response.text}"
        )


    emails = response.json()


    # --------------------------------------------------------
    # PREFER PRIMARY + VERIFIED
    # --------------------------------------------------------

    for item in emails:

        if (
            item.get("primary")
            and item.get("verified")
            and item.get("email")
        ):

            return (
                item["email"]
                .lower()
                .strip()
            )


    # --------------------------------------------------------
    # OTHERWISE USE ANY VERIFIED EMAIL
    # --------------------------------------------------------

    for item in emails:

        if (
            item.get("verified")
            and item.get("email")
        ):

            return (
                item["email"]
                .lower()
                .strip()
            )


    raise RuntimeError(
        "No verified email address was found "
        "for this GitHub account."
    )


# ============================================================
# GITHUB
# COMPLETE OAUTH PROFILE
# ============================================================

def authenticate_github(
    code: str,
) -> dict:

    token_data = (
        exchange_github_code(
            code
        )
    )


    access_token = (
        token_data.get(
            "access_token"
        )
    )


    profile = (
        get_github_profile(
            access_token
        )
    )


    github_id = (
        profile.get(
            "id"
        )
    )


    if github_id is None:

        raise RuntimeError(
            "GitHub account ID was not returned."
        )


    email = (
        get_github_email(
            access_token,
            profile,
        )
    )


    name = (
        profile.get("name")
        or profile.get("login")
        or email.split("@")[0]
    )


    return {
        "provider":
            "github",

        "provider_id":
            str(github_id),

        "name":
            name,

        "email":
            email,

        "avatar_url":
            profile.get(
                "avatar_url"
            ),
    }