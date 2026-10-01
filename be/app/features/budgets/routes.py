from typing import Any

from flask import Blueprint, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.features.budgets.models import Budget
from app.features.budgets.schemas import BudgetFilter, BudgetInput, BudgetUpdate
from app.features.categories.service import require_category
from app.shared.auth import current_user_id
from app.shared.clock import current_month
from app.shared.db import session
from app.shared.fields import money
from app.shared.http import ApiError, ok
from app.shared.ownership import owned
from app.shared.validation import body, query

blueprint = Blueprint("budgets", __name__, url_prefix="/budgets")

missing = "That budget was not found."


def budget_view(budget: Budget) -> dict[str, Any]:
    return {
        "id": budget.id,
        "categoryId": budget.category_id,
        "month": budget.month,
        "limitAmount": money(budget.limit_amount),
    }


@blueprint.get("")
def list_budgets() -> Response:
    month = query(BudgetFilter).month or current_month()
    rows = session().scalars(
        select(Budget).where(Budget.user_id == current_user_id(), Budget.month == month).order_by(Budget.id)
    )
    return ok("Budgets found.", [budget_view(row) for row in rows])


@blueprint.post("")
def create_budget() -> Response:
    data = body(BudgetInput)
    db = session()
    user_id = current_user_id()
    require_category(db, data.category_id, user_id)
    budget = Budget(
        user_id=user_id, category_id=data.category_id, month=data.month, limit_amount=data.limit_amount
    )
    db.add(budget)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "That category already has a budget for this month.") from None
    return ok("Budget created.", budget_view(budget), status=201)


@blueprint.patch("/<int:record_id>")
def update_budget(record_id: int) -> Response:
    data = body(BudgetUpdate)
    db = session()
    budget = owned(db, Budget, record_id, current_user_id(), missing)
    budget.limit_amount = data.limit_amount
    db.commit()
    return ok("Budget updated.", budget_view(budget))


@blueprint.delete("/<int:record_id>")
def delete_budget(record_id: int) -> Response:
    db = session()
    db.delete(owned(db, Budget, record_id, current_user_id(), missing))
    db.commit()
    return ok("Budget deleted.")
