from typing import Any

from flask import Blueprint, Response
from sqlalchemy import ColumnElement, func, select

from app.features.categories.service import require_category
from app.features.expenses.models import Expense
from app.features.expenses.schemas import ExpenseFilter, ExpenseInput, ExpenseUpdate
from app.shared.auth import current_user_id
from app.shared.clock import timestamp
from app.shared.db import session
from app.shared.fields import money
from app.shared.http import ok
from app.shared.ownership import owned
from app.shared.validation import body, query

blueprint = Blueprint("expenses", __name__, url_prefix="/expenses")

missing = "That expense was not found."


def expense_view(expense: Expense) -> dict[str, Any]:
    return {
        "id": expense.id,
        "categoryId": expense.category_id,
        "amount": money(expense.amount),
        "date": expense.date.isoformat(),
        "note": expense.note,
        "createdAt": timestamp(expense.created_at),
        "updatedAt": timestamp(expense.updated_at),
    }


@blueprint.get("")
def list_expenses() -> Response:
    filters = query(ExpenseFilter)
    conditions: list[ColumnElement[bool]] = [Expense.user_id == current_user_id()]
    if filters.start_date:
        conditions.append(Expense.date >= filters.start_date)
    if filters.end_date:
        conditions.append(Expense.date <= filters.end_date)
    if filters.category_id:
        conditions.append(Expense.category_id == filters.category_id)

    db = session()
    total, amount = db.execute(
        select(func.count(), func.coalesce(func.sum(Expense.amount), 0)).where(*conditions)
    ).one()
    rows = db.scalars(
        select(Expense)
        .where(*conditions)
        .order_by(Expense.date.desc(), Expense.id.desc())
        .offset((filters.page - 1) * filters.limit)
        .limit(filters.limit)
    )
    meta = {"page": filters.page, "limit": filters.limit, "total": total, "totalAmount": money(amount)}
    return ok("Expenses found.", [expense_view(row) for row in rows], meta=meta)


@blueprint.post("")
def create_expense() -> Response:
    data = body(ExpenseInput)
    db = session()
    user_id = current_user_id()
    require_category(db, data.category_id, user_id)
    expense = Expense(
        user_id=user_id,
        category_id=data.category_id,
        amount=data.amount,
        date=data.date,
        note=data.note,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return ok("Expense added.", expense_view(expense), status=201)


@blueprint.get("/<int:record_id>")
def read_expense(record_id: int) -> Response:
    expense = owned(session(), Expense, record_id, current_user_id(), missing)
    return ok("Expense found.", expense_view(expense))


@blueprint.patch("/<int:record_id>")
def update_expense(record_id: int) -> Response:
    data = body(ExpenseUpdate)
    db = session()
    user_id = current_user_id()
    expense = owned(db, Expense, record_id, user_id, missing)
    changes = data.model_dump(exclude_unset=True)
    if changes.get("category_id") is not None:
        require_category(db, changes["category_id"], user_id)
    for name, value in changes.items():
        setattr(expense, name, value)
    db.commit()
    db.refresh(expense)
    return ok("Expense updated.", expense_view(expense))


@blueprint.delete("/<int:record_id>")
def delete_expense(record_id: int) -> Response:
    db = session()
    db.delete(owned(db, Expense, record_id, current_user_id(), missing))
    db.commit()
    return ok("Expense deleted.")
