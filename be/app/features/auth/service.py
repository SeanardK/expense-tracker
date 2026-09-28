import hashlib
import secrets
import uuid
from datetime import timedelta
from functools import lru_cache

import bcrypt
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.features.auth.models import RefreshToken, User
from app.features.categories.models import Category, predefined_categories
from app.shared.clock import now
from app.shared.http import ApiError

refresh_lifetime = timedelta(days=30)


@lru_cache(maxsize=1)
def unused_hash() -> bytes:
    return bcrypt.hashpw(b"no account uses this password", bcrypt.gensalt())


def digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_user(db: Session, email: str, password: str) -> User:
    user = User(email=email, password_hash=bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode())
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "That email is already registered.") from None
    db.add_all(
        Category(user_id=user.id, name=name, color=color, is_predefined=True)
        for name, color in predefined_categories
    )
    db.flush()
    db.refresh(user)
    return user


def verify_credentials(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    stored = user.password_hash.encode() if user else unused_hash()
    attempt = password.encode()
    matches = len(attempt) <= 72 and bcrypt.checkpw(attempt, stored)
    if user is None or not matches:
        raise ApiError(401, "Email or password is wrong.")
    return user


def issue_refresh_token(
    db: Session, user_id: int, family_id: str | None = None, rotated_from: int | None = None
) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        RefreshToken(
            user_id=user_id,
            family_id=family_id or str(uuid.uuid4()),
            token_hash=digest(token),
            expires_at=now() + refresh_lifetime,
            rotated_from=rotated_from,
        )
    )
    return token
