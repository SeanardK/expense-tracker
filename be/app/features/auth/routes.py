from typing import Any

from flask import Blueprint, Response, current_app

from app.features.auth.models import User
from app.features.auth.schemas import LoginInput, RefreshInput, RegisterInput
from app.features.auth.service import (
    create_user,
    issue_refresh_token,
    revoke_family,
    rotate_refresh_token,
    verify_credentials,
)
from app.shared.auth import current_user_id, sign_access_token
from app.shared.clock import timestamp
from app.shared.db import session
from app.shared.http import ApiError, ok
from app.shared.validation import body

blueprint = Blueprint("auth", __name__, url_prefix="/auth")


def user_view(user: User) -> dict[str, Any]:
    return {"id": user.id, "email": user.email, "createdAt": timestamp(user.created_at)}


def session_view(user: User, refresh_token: str) -> dict[str, Any]:
    return {
        "accessToken": sign_access_token(user.id, current_app.config["SETTINGS"].jwt_secret),
        "refreshToken": refresh_token,
        "user": user_view(user),
    }


@blueprint.post("/register")
def register() -> Response:
    data = body(RegisterInput)
    db = session()
    user = create_user(db, data.email, data.password)
    refresh_token = issue_refresh_token(db, user.id)
    db.commit()
    return ok("Account created.", session_view(user, refresh_token), status=201)


@blueprint.post("/login")
def login() -> Response:
    data = body(LoginInput)
    db = session()
    user = verify_credentials(db, data.email, data.password)
    refresh_token = issue_refresh_token(db, user.id)
    db.commit()
    return ok("Signed in.", session_view(user, refresh_token))


@blueprint.post("/refresh")
def refresh() -> Response:
    data = body(RefreshInput)
    db = session()
    user, refresh_token = rotate_refresh_token(db, data.refresh_token)
    db.commit()
    return ok("Session renewed.", session_view(user, refresh_token))


@blueprint.post("/logout")
def logout() -> Response:
    data = body(RefreshInput)
    db = session()
    revoke_family(db, data.refresh_token)
    db.commit()
    return ok("Signed out.")


@blueprint.get("/me")
def me() -> Response:
    user = session().get(User, current_user_id())
    if user is None:
        raise ApiError(401, "Sign in to continue.")
    return ok("Account found.", user_view(user))
