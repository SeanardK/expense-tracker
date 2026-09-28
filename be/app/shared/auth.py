from datetime import UTC, datetime, timedelta

import jwt
from flask import Flask, current_app, g, request

from app.shared.http import ApiError

issuer = "expense-api"
audience = "expense-app"
access_lifetime = timedelta(minutes=15)

public_endpoints = {"health.health", "auth.register", "auth.login", "auth.refresh", "auth.logout"}


def sign_access_token(user_id: int, secret: str) -> str:
    now = datetime.now(UTC)
    claims = {"sub": str(user_id), "iss": issuer, "aud": audience, "iat": now, "exp": now + access_lifetime}
    return jwt.encode(claims, secret, algorithm="HS256")


def read_user_id(header: str, secret: str) -> int | None:
    if not header.startswith("Bearer "):
        return None
    try:
        claims = jwt.decode(
            header.removeprefix("Bearer "),
            secret,
            algorithms=["HS256"],
            issuer=issuer,
            audience=audience,
            options={"require": ["sub", "exp", "iss", "aud"]},
        )
        return int(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None


def current_user_id() -> int:
    user_id: int | None = g.get("user_id")
    if user_id is None:
        raise ApiError(401, "Sign in to continue.")
    return user_id


def register_guard(app: Flask) -> None:
    @app.before_request
    def require_token() -> None:
        if request.endpoint is None or request.endpoint in public_endpoints:
            return
        secret = current_app.config["SETTINGS"].jwt_secret
        g.user_id = read_user_id(request.headers.get("Authorization", ""), secret)
        current_user_id()
