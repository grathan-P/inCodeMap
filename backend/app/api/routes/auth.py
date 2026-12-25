import secrets
import hmac

import httpx
import jwt

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response
)
from fastapi.responses import RedirectResponse
from itsdangerous import (
    URLSafeTimedSerializer,
    BadSignature,
    SignatureExpired
)
from sqlalchemy import select
from sqlalchemy.orm import Session
from urllib.parse import urlencode

from app.core.config import settings
from app.core.security import create_access_token
from app.db.session import get_db
from app.models.user import User
from app.api.dependencies import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


state_serializer = URLSafeTimedSerializer(
    settings.GITHUB_STATE_SECRET,
    salt="github-oauth-login"
)


GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_USER_URL = "https://api.github.com/user"


def frontend_redirect(status_value: str):
    return RedirectResponse(
        url=(
            f"{settings.FRONTEND_URL.rstrip('/')}"
            f"/auth/callback?status={status_value}"
        ),
        status_code=302
    )


@router.get("/github/login")
def github_login():

    nonce = secrets.token_urlsafe(32)

    state = state_serializer.dumps({
        "purpose": "github_oauth_login",
        "nonce": nonce
    })

    params = {
        "client_id": settings.GITHUB_CLIENT_ID,
        "redirect_uri": settings.GITHUB_OAUTH_REDIRECT_URI,
        "scope": "read:user user:email",
        "state": state
    }

    authorization_url = (
        f"{GITHUB_AUTHORIZE_URL}?{urlencode(params)}"
    )

    response = RedirectResponse(
        url=authorization_url,
        status_code=302
    )

    response.set_cookie(
        key="github_oauth_state",
        value=nonce,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
        max_age=600,
        path="/api/v1/auth/github/callback"
    )

    return response


@router.get("/github/callback")
async def github_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db)
):

    if error or not code or not state:
        response = frontend_redirect("error")
        response.delete_cookie(
            "github_oauth_state",
            path="/api/v1/auth/github/callback"
        )
        return response

    # Validate OAuth state to prevent CSRF.
    try:
        state_data = state_serializer.loads(
            state,
            max_age=600
        )

        cookie_nonce = request.cookies.get(
            "github_oauth_state"
        )

        if (
            state_data.get("purpose") != "github_oauth_login"
            or not cookie_nonce
            or not hmac.compare_digest(
                state_data.get("nonce", ""),
                cookie_nonce
            )
        ):
            raise ValueError("Invalid OAuth state.")

    except (
        BadSignature,
        SignatureExpired,
        ValueError
    ):
        response = frontend_redirect("error")
        response.delete_cookie(
            "github_oauth_state",
            path="/api/v1/auth/github/callback"
        )
        return response

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:

            # Exchange authorization code for access token.
            token_response = await client.post(
                GITHUB_TOKEN_URL,
                headers={
                    "Accept": "application/json"
                },
                data={
                    "client_id": settings.GITHUB_CLIENT_ID,
                    "client_secret": settings.GITHUB_CLIENT_SECRET,
                    "code": code,
                    "redirect_uri": settings.GITHUB_OAUTH_REDIRECT_URI,
                    "state": state
                }
            )

            token_response.raise_for_status()

            token_data = token_response.json()

            github_access_token = token_data.get(
                "access_token"
            )

            if not github_access_token:
                raise ValueError(
                    "GitHub did not return an access token."
                )

            # Fetch authenticated GitHub profile.
            user_response = await client.get(
                GITHUB_USER_URL,
                headers={
                    "Authorization": (
                        f"Bearer {github_access_token}"
                    ),
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28"
                }
            )

            user_response.raise_for_status()

            github_profile = user_response.json()

        github_user_id = github_profile["id"]

        user = db.scalar(
            select(User).where(
                User.github_user_id == github_user_id
            )
        )

        if user is None:
            user = User(
                github_user_id=github_user_id,
                github_login=github_profile["login"],
                name=github_profile.get("name"),
                email=github_profile.get("email"),
                avatar_url=github_profile.get("avatar_url")
            )

            db.add(user)

        else:
            user.github_login = github_profile["login"]
            user.name = github_profile.get("name")
            user.email = github_profile.get("email")
            user.avatar_url = github_profile.get("avatar_url")

        db.commit()
        db.refresh(user)

        access_token = create_access_token(user.id)

        response = frontend_redirect("success")

        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=settings.APP_ENV == "production",
            samesite="lax",
            max_age=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/"
        )

        response.delete_cookie(
            "github_oauth_state",
            path="/api/v1/auth/github/callback"
        )

        return response

    except (
        httpx.HTTPError,
        KeyError,
        ValueError,
        jwt.PyJWTError
    ):
        db.rollback()

        response = frontend_redirect("error")
        response.delete_cookie(
            "github_oauth_state",
            path="/api/v1/auth/github/callback"
        )

        return response


@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "github_user_id": current_user.github_user_id,
        "github_login": current_user.github_login,
        "name": current_user.name,
        "email": current_user.email,
        "avatar_url": current_user.avatar_url
    }


@router.post("/logout")
def logout():

    response = Response(
        content='{"message":"Logged out successfully."}',
        media_type="application/json"
    )

    response.delete_cookie(
        key="access_token",
        path="/"
    )

    return response