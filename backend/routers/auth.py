import os
import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import text

from auth import (
    CurrentUser,
    get_current_user,
    hash_password,
    hash_session_token,
    new_session_token,
    session_token_scheme,
    verify_password,
)
from database import engine

router = APIRouter(prefix="/auth", tags=["authentication"])
_SESSION_LIFETIME = timedelta(days=30)
_DUMMY_PASSWORD_HASH = hash_password("invalid-login-placeholder")


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be blank")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Enter a valid email address")
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Enter a valid email address")
        return value


def _create_session(connection, user: dict) -> dict:
    token = new_session_token()
    expires_at = datetime.now(timezone.utc) + _SESSION_LIFETIME
    connection.execute(
        text("""
            INSERT INTO auth_sessions (token_hash, user_id, expires_at)
            VALUES (:token_hash, :user_id, :expires_at)
        """),
        {
            "token_hash": hash_session_token(token),
            "user_id": user["user_id"],
            "expires_at": expires_at,
        },
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "user": user,
    }


@router.post("/register", status_code=201)
def register(request: RegisterRequest):
    password_hash = hash_password(request.password)
    with engine.begin() as connection:
        row = connection.execute(
            text("""
                INSERT INTO users (name, email, password_hash)
                VALUES (:name, :email, :password_hash)
                ON CONFLICT (email) DO NOTHING
                RETURNING user_id, name, email
            """),
            {
                "name": request.name,
                "email": request.email,
                "password_hash": password_hash,
            },
        ).mappings().one_or_none()

        if row is None:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists",
            )

        return _create_session(connection, dict(row))


@router.post("/login")
def login(request: LoginRequest):
    with engine.connect() as connection:
        row = connection.execute(
            text("""
                SELECT user_id, name, email, password_hash
                FROM users
                WHERE email = :email
            """),
            {"email": request.email},
        ).mappings().one_or_none()

    stored_hash = row["password_hash"] if row is not None else None
    valid_password = verify_password(
        request.password,
        stored_hash or _DUMMY_PASSWORD_HASH,
    )
    if row is None or not valid_password:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    with engine.begin() as connection:
        return _create_session(
            connection,
            {
                "user_id": row["user_id"],
                "name": row["name"],
                "email": row["email"],
            },
        )


@router.post("/dev-session")
def create_local_demo_session(request: Request):
    client_host = request.client.host if request.client is not None else None
    if (
        os.getenv("ENABLE_LOCAL_DEMO_LOGIN") != "true"
        or client_host not in {"127.0.0.1", "::1"}
        or request.url.hostname not in {"localhost", "127.0.0.1", "::1"}
    ):
        raise HTTPException(status_code=404, detail="Local demo login is disabled")

    demo_email = "demo@taskmanager.local"
    password_hash = hash_password(secrets.token_urlsafe(32))
    with engine.begin() as connection:
        user = connection.execute(
            text("""
                INSERT INTO users (name, email, password_hash)
                VALUES ('Local Demo', :email, :password_hash)
                ON CONFLICT (email) DO NOTHING
                RETURNING user_id, name, email
            """),
            {"email": demo_email, "password_hash": password_hash},
        ).mappings().one_or_none()

        if user is None:
            user = connection.execute(
                text("""
                    SELECT user_id, name, email
                    FROM users
                    WHERE email = :email
                """),
                {"email": demo_email},
            ).mappings().one()

        return _create_session(connection, dict(user))


@router.post("/logout", status_code=204)
def logout(
    current_user: CurrentUser = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(session_token_scheme),
) -> Response:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Sign in to continue")

    with engine.begin() as connection:
        connection.execute(
            text("""
                DELETE FROM auth_sessions
                WHERE token_hash = :token_hash AND user_id = :user_id
            """),
            {
                "token_hash": hash_session_token(credentials.credentials),
                "user_id": current_user.user_id,
            },
        )
    return Response(status_code=204)
