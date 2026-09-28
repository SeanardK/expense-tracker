from flask import Flask, g, request
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from app.shared.auth import public_endpoints
from app.shared.config import Settings

safe_methods = {"GET", "HEAD", "OPTIONS"}


def caller() -> str:
    user_id = g.get("user_id")
    return f"user:{user_id}" if user_id is not None else f"address:{get_remote_address()}"


def exempt_from_write_limit() -> bool:
    return request.method in safe_methods or request.endpoint is None or request.endpoint in public_endpoints


def register_limits(app: Flask, settings: Settings) -> None:
    limiter = Limiter(
        key_func=caller,
        app=app,
        storage_uri="memory://",
        application_limits=[f"{settings.write_rate_limit} per minute"],
        application_limits_exempt_when=exempt_from_write_limit,
    )
    credentials = limiter.shared_limit(f"{settings.auth_rate_limit} per minute", scope="credentials")
    refreshing = limiter.limit(f"{settings.auth_rate_limit * 3} per minute")
    limits = {"auth.register": credentials, "auth.login": credentials, "auth.refresh": refreshing}
    for endpoint, limit in limits.items():
        if endpoint in app.view_functions:
            app.view_functions[endpoint] = limit(app.view_functions[endpoint])  # type: ignore[assignment]
