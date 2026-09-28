# ============================================================
# MULTI AI RESPONSE COMPARATOR
# email_service.py
#
# Brevo Transactional Email Service
#
# Features:
# - Password Reset Email
# - Account Verification Email
# ============================================================

import os

import requests

from dotenv import load_dotenv


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()


# ============================================================
# BREVO CONFIGURATION
# ============================================================

BREVO_API_KEY = os.getenv(
    "BREVO_API_KEY"
)


BREVO_SENDER_EMAIL = os.getenv(
    "BREVO_SENDER_EMAIL"
)


BREVO_SENDER_NAME = os.getenv(
    "BREVO_SENDER_NAME",
    "Multi AI Workspace",
)


BREVO_API_URL = (
    "https://api.brevo.com/v3/smtp/email"
)


# ============================================================
# CONFIGURATION CHECK
# ============================================================

def validate_brevo_configuration():
    """
    Make sure the required Brevo environment
    variables are available.
    """

    if not BREVO_API_KEY:

        raise RuntimeError(
            "BREVO_API_KEY is not configured."
        )


    if not BREVO_SENDER_EMAIL:

        raise RuntimeError(
            "BREVO_SENDER_EMAIL is not configured."
        )


# ============================================================
# GENERIC BREVO EMAIL FUNCTION
# ============================================================

def send_email(
    receiver_email: str,
    subject: str,
    html_content: str,
):
    """
    Send a transactional email through Brevo.
    """

    validate_brevo_configuration()


    # --------------------------------------------------------
    # HEADERS
    # --------------------------------------------------------

    headers = {
        "accept":
            "application/json",

        "api-key":
            BREVO_API_KEY,

        "content-type":
            "application/json",
    }


    # --------------------------------------------------------
    # REQUEST BODY
    # --------------------------------------------------------

    payload = {

        "sender": {
            "name":
                BREVO_SENDER_NAME,

            "email":
                BREVO_SENDER_EMAIL,
        },


        "to": [
            {
                "email":
                    receiver_email,
            }
        ],


        "subject":
            subject,


        "htmlContent":
            html_content,
    }


    # --------------------------------------------------------
    # SEND REQUEST
    # --------------------------------------------------------

    try:

        response = requests.post(
            BREVO_API_URL,
            headers=headers,
            json=payload,
            timeout=20,
        )


    except requests.RequestException as error:

        raise RuntimeError(
            "Unable to connect to Brevo: "
            f"{error}"
        ) from error


    # --------------------------------------------------------
    # BREVO ERROR
    # --------------------------------------------------------

    if not response.ok:

        raise RuntimeError(
            "Brevo email error: "
            f"{response.status_code} "
            f"{response.text}"
        )


    # --------------------------------------------------------
    # SUCCESS RESPONSE
    # --------------------------------------------------------

    try:

        return response.json()

    except ValueError:

        return {
            "success":
                True,

            "status_code":
                response.status_code,
        }


# ============================================================
# PASSWORD RESET EMAIL
# ============================================================

def send_password_reset_email(
    receiver_email: str,
    reset_url: str,
):
    """
    Send password reset link to a registered user.
    """

    subject = (
        "Reset your password - "
        "Multi AI Workspace"
    )


    html_content = f"""
    <!DOCTYPE html>

    <html>
    <head>
        <meta charset="UTF-8">

        <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
        >

        <title>
            Reset Password
        </title>
    </head>


    <body
        style="
            margin: 0;
            padding: 0;
            background-color: #f5f5f5;
            font-family: Arial, Helvetica, sans-serif;
        "
    >

        <table
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="
                background-color: #f5f5f5;
                padding: 30px 15px;
            "
        >

            <tr>

                <td align="center">

                    <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                            max-width: 520px;
                            background-color: #ffffff;
                            border-radius: 12px;
                            overflow: hidden;
                            border: 1px solid #e7e7e7;
                        "
                    >

                        <!-- HEADER -->

                        <tr>

                            <td
                                align="center"
                                style="
                                    padding: 30px 30px 15px;
                                "
                            >

                                <div
                                    style="
                                        display: inline-block;
                                        background-color: #111111;
                                        color: #ffffff;
                                        width: 48px;
                                        height: 48px;
                                        line-height: 48px;
                                        border-radius: 12px;
                                        font-size: 14px;
                                        font-weight: bold;
                                        text-align: center;
                                    "
                                >
                                    AI
                                </div>

                            </td>

                        </tr>


                        <!-- CONTENT -->

                        <tr>

                            <td
                                style="
                                    padding: 10px 35px 35px;
                                    text-align: center;
                                "
                            >

                                <h2
                                    style="
                                        margin: 10px 0 12px;
                                        color: #202123;
                                        font-size: 24px;
                                    "
                                >
                                    Reset your password
                                </h2>


                                <p
                                    style="
                                        margin: 0 0 25px;
                                        color: #666666;
                                        font-size: 14px;
                                        line-height: 1.6;
                                    "
                                >
                                    We received a request to reset
                                    the password for your Multi AI
                                    Workspace account.
                                </p>


                                <!-- BUTTON -->

                                <a
                                    href="{reset_url}"

                                    style="
                                        display: inline-block;
                                        padding: 13px 24px;
                                        background-color: #111111;
                                        color: #ffffff;
                                        text-decoration: none;
                                        border-radius: 8px;
                                        font-size: 14px;
                                        font-weight: bold;
                                    "
                                >
                                    Reset Password
                                </a>


                                <p
                                    style="
                                        margin: 25px 0 0;
                                        color: #888888;
                                        font-size: 12px;
                                        line-height: 1.6;
                                    "
                                >
                                    This password reset link is valid
                                    for 15 minutes.
                                </p>


                                <p
                                    style="
                                        margin: 10px 0 0;
                                        color: #888888;
                                        font-size: 12px;
                                        line-height: 1.6;
                                    "
                                >
                                    If you did not request a password
                                    reset, you can safely ignore this
                                    email.
                                </p>


                                <!-- FALLBACK URL -->

                                <div
                                    style="
                                        margin-top: 25px;
                                        padding-top: 20px;
                                        border-top: 1px solid #eeeeee;
                                    "
                                >

                                    <p
                                        style="
                                            margin: 0 0 8px;
                                            color: #999999;
                                            font-size: 11px;
                                        "
                                    >
                                        If the button does not work,
                                        copy and paste this link into
                                        your browser:
                                    </p>


                                    <p
                                        style="
                                            margin: 0;
                                            word-break: break-all;
                                            color: #555555;
                                            font-size: 11px;
                                        "
                                    >
                                        {reset_url}
                                    </p>

                                </div>

                            </td>

                        </tr>

                    </table>

                </td>

            </tr>

        </table>

    </body>
    </html>
    """


    return send_email(
        receiver_email=
            receiver_email,

        subject=
            subject,

        html_content=
            html_content,
    )


# ============================================================
# EMAIL VERIFICATION
# ============================================================

def send_verification_email(
    receiver_email: str,
    verification_url: str,
):
    """
    Send account verification email.

    The user must click this link before a local
    email/password account can sign in.
    """

    subject = (
        "Verify your email - "
        "Multi AI Workspace"
    )


    html_content = f"""
    <!DOCTYPE html>

    <html>
    <head>

        <meta charset="UTF-8">

        <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
        >

        <title>
            Verify Email
        </title>

    </head>


    <body
        style="
            margin: 0;
            padding: 0;
            background-color: #f5f5f5;
            font-family: Arial, Helvetica, sans-serif;
        "
    >

        <table
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="
                background-color: #f5f5f5;
                padding: 30px 15px;
            "
        >

            <tr>

                <td align="center">

                    <table
                        width="100%"
                        cellpadding="0"
                        cellspacing="0"
                        border="0"
                        style="
                            max-width: 520px;
                            background-color: #ffffff;
                            border-radius: 12px;
                            overflow: hidden;
                            border: 1px solid #e7e7e7;
                        "
                    >

                        <!-- LOGO -->

                        <tr>

                            <td
                                align="center"
                                style="
                                    padding: 30px 30px 15px;
                                "
                            >

                                <div
                                    style="
                                        display: inline-block;
                                        width: 48px;
                                        height: 48px;
                                        line-height: 48px;
                                        border-radius: 12px;
                                        background-color: #111111;
                                        color: #ffffff;
                                        font-size: 14px;
                                        font-weight: bold;
                                        text-align: center;
                                    "
                                >
                                    AI
                                </div>

                            </td>

                        </tr>


                        <!-- CONTENT -->

                        <tr>

                            <td
                                style="
                                    padding: 10px 35px 35px;
                                    text-align: center;
                                "
                            >

                                <h2
                                    style="
                                        margin: 10px 0 12px;
                                        color: #202123;
                                        font-size: 24px;
                                    "
                                >
                                    Verify your email
                                </h2>


                                <p
                                    style="
                                        margin: 0 0 10px;
                                        color: #666666;
                                        font-size: 14px;
                                        line-height: 1.6;
                                    "
                                >
                                    Thanks for creating your
                                    Multi AI Workspace account.
                                </p>


                                <p
                                    style="
                                        margin: 0 0 25px;
                                        color: #666666;
                                        font-size: 14px;
                                        line-height: 1.6;
                                    "
                                >
                                    Please confirm that this email
                                    address belongs to you before
                                    signing in.
                                </p>


                                <!-- VERIFY BUTTON -->

                                <a
                                    href="{verification_url}"

                                    style="
                                        display: inline-block;
                                        padding: 13px 26px;
                                        background-color: #111111;
                                        color: #ffffff;
                                        text-decoration: none;
                                        border-radius: 8px;
                                        font-size: 14px;
                                        font-weight: bold;
                                    "
                                >
                                    Verify Email
                                </a>


                                <p
                                    style="
                                        margin: 25px 0 0;
                                        color: #888888;
                                        font-size: 12px;
                                        line-height: 1.6;
                                    "
                                >
                                    For security, this verification
                                    link will expire.
                                </p>


                                <p
                                    style="
                                        margin: 10px 0 0;
                                        color: #888888;
                                        font-size: 12px;
                                        line-height: 1.6;
                                    "
                                >
                                    If you did not create this
                                    account, you can safely ignore
                                    this email.
                                </p>


                                <!-- FALLBACK LINK -->

                                <div
                                    style="
                                        margin-top: 25px;
                                        padding-top: 20px;
                                        border-top: 1px solid #eeeeee;
                                    "
                                >

                                    <p
                                        style="
                                            margin: 0 0 8px;
                                            color: #999999;
                                            font-size: 11px;
                                            line-height: 1.5;
                                        "
                                    >
                                        If the Verify Email button
                                        does not work, copy and paste
                                        this link into your browser:
                                    </p>


                                    <p
                                        style="
                                            margin: 0;
                                            word-break: break-all;
                                            color: #555555;
                                            font-size: 11px;
                                            line-height: 1.5;
                                        "
                                    >
                                        {verification_url}
                                    </p>

                                </div>

                            </td>

                        </tr>

                    </table>


                    <!-- FOOTER -->

                    <p
                        style="
                            margin: 18px 0 0;
                            color: #999999;
                            font-size: 11px;
                        "
                    >
                        Multi AI Response Comparator
                    </p>

                </td>

            </tr>

        </table>

    </body>
    </html>
    """


    return send_email(
        receiver_email=
            receiver_email,

        subject=
            subject,

        html_content=
            html_content,
    )