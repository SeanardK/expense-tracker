from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Mapped, Session

from app.shared.db import Base
from app.shared.http import ApiError

max_id = 2_147_483_647


def owned[Model: Base](db: Session, model: type[Model], record_id: int, user_id: int, missing: str) -> Model:
    table: Any = model
    owner: Mapped[int] = table.user_id
    found = None
    if 0 < record_id <= max_id:
        found = db.scalar(select(model).where(table.id == record_id, owner == user_id))
    if found is None:
        raise ApiError(404, missing)
    return found
