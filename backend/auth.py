import base64
import hashlib
import hmac
import os
import secrets

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from .database import create_database_engine


router = APIRouter(prefix="/api/auth", tags=["authentication"])

COOKIE_NAME = "nordic_session"
SESSION_SECONDS = 7 * 24 * 60 * 60
PASSWORD_ITERATIONS = 600_000


def is_production() -> bool:
    return os.environ.get("APP_ENV", "development").strip().lower() == "production"


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=10, max_length=128)


def get_engine():
    try:
        return create_database_engine()
    except RuntimeError as error:
        raise HTTPException(
            status_code=503,
            detail="Database connection is not configured.",
        ) from error


def normalize_email(email: str) -> str:
    value = email.strip().lower()

    if value.count("@") != 1:
        raise HTTPException(status_code=422, detail="Invalid email address.")

    local, domain = value.split("@")

    if not local or "." not in domain or any(char.isspace() for char in value):
        raise HTTPException(status_code=422, detail="Invalid email address.")

    return value


def hash_password(password: str) -> str:
    salt = os.urandom(16)

    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS,
    )

    return "$".join([
        "pbkdf2_sha256",
        str(PASSWORD_ITERATIONS),
        base64.b64encode(salt).decode("ascii"),
        base64.b64encode(digest).decode("ascii"),
    ])


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, iterations, salt_text, expected_text = stored.split("$")

        if algorithm != "pbkdf2_sha256":
            return False

        salt = base64.b64decode(salt_text)
        expected = base64.b64decode(expected_text)

        actual = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt,
            int(iterations),
        )

        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


@router.post("/register", status_code=201)
def register(credentials: Credentials):
    if is_production() and os.environ.get("PUBLIC_REGISTRATION_ENABLED") != "1":
        raise HTTPException(status_code=403, detail="Public registration is disabled.")

    if os.environ.get("EMAIL_AUTH_ENABLED") == "1":
        raise HTTPException(status_code=403, detail="Please register through email verification.")

    email = normalize_email(credentials.email)
    password_hash = hash_password(credentials.password)
    engine = get_engine()

    try:
        with engine.begin() as connection:
            user = connection.execute(
                text("""
                    INSERT INTO users (email, password_hash)
                    VALUES (:email, :password_hash)
                    RETURNING id, email
                """),
                {
                    "email": email,
                    "password_hash": password_hash,
                },
            ).mappings().one()

            return dict(user)

    except IntegrityError as error:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        ) from error
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not create account.",
        ) from error
    finally:
        engine.dispose()


@router.post("/login")
def login(credentials: Credentials, response: Response):
    email = normalize_email(credentials.email)
    engine = get_engine()

    try:
        with engine.begin() as connection:
            verified_column = ", email_verified_at" if os.environ.get("EMAIL_AUTH_ENABLED") == "1" else ""
            user = connection.execute(
                text(f"""
                    SELECT id, email, password_hash{verified_column}
                    FROM users
                    WHERE email = :email
                    FOR UPDATE
                """),
                {"email": email},
            ).mappings().first()

            if not user or not verify_password(
                credentials.password,
                user["password_hash"],
            ):
                raise HTTPException(
                    status_code=401,
                    detail="Incorrect email or password.",
                )

            if os.environ.get("EMAIL_AUTH_ENABLED") == "1" and not user["email_verified_at"]:
                raise HTTPException(status_code=403, detail="Verify your email by resetting your password.")

            token = secrets.token_urlsafe(32)

            connection.execute(
                text("""
                    INSERT INTO user_sessions
                        (user_id, token_hash, expires_at)
                    VALUES
                        (
                            :user_id,
                            :token_hash,
                            CURRENT_TIMESTAMP + INTERVAL '7 days'
                        )
                """),
                {
                    "user_id": user["id"],
                    "token_hash": hash_token(token),
                },
            )

            response.set_cookie(
                key=COOKIE_NAME,
                value=token,
                max_age=SESSION_SECONDS,
                httponly=True,
                samesite="lax",
                secure=is_production(),
                path="/",
            )

            return {"id": user["id"], "email": user["email"]}

    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not log in.",
        ) from error
    finally:
        engine.dispose()


@router.get("/me")
def current_user(request: Request):
    token = request.cookies.get(COOKIE_NAME)

    if not token:
        raise HTTPException(status_code=401, detail="Not logged in.")

    engine = get_engine()

    try:
        with engine.connect() as connection:
            verified_clause = "AND users.email_verified_at IS NOT NULL" if os.environ.get("EMAIL_AUTH_ENABLED") == "1" else ""
            user = connection.execute(
                text(f"""
                    SELECT users.id, users.email
                    FROM user_sessions
                    JOIN users ON users.id = user_sessions.user_id
                    WHERE user_sessions.token_hash = :token_hash
                      AND user_sessions.expires_at > CURRENT_TIMESTAMP
                      {verified_clause}
                """),
                {"token_hash": hash_token(token)},
            ).mappings().first()

            if not user:
                raise HTTPException(status_code=401, detail="Session expired.")

            return dict(user)

    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="Could not read the session.",
        ) from error
    finally:
        engine.dispose()


@router.post("/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE_NAME)

    if token:
        engine = get_engine()

        try:
            with engine.begin() as connection:
                connection.execute(
                    text("""
                        DELETE FROM user_sessions
                        WHERE token_hash = :token_hash
                    """),
                    {"token_hash": hash_token(token)},
                )
        except SQLAlchemyError as error:
            raise HTTPException(
                status_code=503,
                detail="Could not log out.",
            ) from error
        finally:
            engine.dispose()

    response.delete_cookie(key=COOKIE_NAME, path="/")

    return {"message": "Logged out."}
