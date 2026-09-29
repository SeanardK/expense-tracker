from typing import Any

from flask import Blueprint, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.features.categories.models import Category
from app.features.categories.schemas import CategoryInput
from app.shared.auth import current_user_id
from app.shared.db import session
from app.shared.http import ApiError, ok
from app.shared.ownership import owned
from app.shared.validation import body

blueprint = Blueprint("categories", __name__, url_prefix="/categories")

missing = "That category was not found."


def category_view(category: Category) -> dict[str, Any]:
    return {
        "id": category.id,
        "name": category.name,
        "color": category.color,
        "isPredefined": category.is_predefined,
    }


@blueprint.get("")
def list_categories() -> Response:
    rows = session().scalars(
        select(Category)
        .where(Category.user_id == current_user_id())
        .order_by(Category.is_predefined.desc(), func.lower(Category.name), Category.id)
    )
    return ok("Categories found.", [category_view(row) for row in rows])


@blueprint.post("")
def create_category() -> Response:
    data = body(CategoryInput)
    db = session()
    category = Category(user_id=current_user_id(), name=data.name, color=data.color)
    db.add(category)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "You already have a category with that name.") from None
    return ok("Category created.", category_view(category), status=201)


@blueprint.delete("/<int:record_id>")
def delete_category(record_id: int) -> Response:
    db = session()
    category = owned(db, Category, record_id, current_user_id(), missing)
    if category.is_predefined:
        raise ApiError(403, "Built in categories cannot be deleted.")
    db.delete(category)
    db.commit()
    return ok("Category deleted.")
