from sqlalchemy import select
from sqlalchemy.orm import Session

from app.features.categories.models import Category
from app.shared.http import ApiError
from app.shared.ownership import max_id


def require_category(db: Session, category_id: int, user_id: int) -> None:
    found = None
    if 0 < category_id <= max_id:
        found = db.scalar(select(Category.id).where(Category.id == category_id, Category.user_id == user_id))
    if found is None:
        raise ApiError(422, "Check the highlighted fields.", {"categoryId": "Choose one of your categories."})
