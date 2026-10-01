from calendar import monthrange
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.features.budgets.models import Budget
from app.features.categories.models import Category
from app.features.expenses.models import Expense
from app.shared.fields import money

uncategorized_name = "Uncategorized"
uncategorized_color = "#8A8F98"
zero = Decimal("0")


def month_bounds(month: str) -> tuple[date, date]:
    year, number = int(month[:4]), int(month[5:])
    return date(year, number, 1), date(year, number, monthrange(year, number)[1])


def monthly_summary(db: Session, user_id: int, month: str) -> dict[str, Any]:
    first, last = month_bounds(month)
    spent_rows = db.execute(
        select(Expense.category_id, Category.name, Category.color, func.sum(Expense.amount).label("total"))
        .outerjoin(Category, Category.id == Expense.category_id)
        .where(Expense.user_id == user_id, Expense.date.between(first, last))
        .group_by(Expense.category_id, Category.name, Category.color)
        .order_by(func.sum(Expense.amount).desc(), Expense.category_id)
    ).all()
    spent = {row.category_id: row.total for row in spent_rows}

    budget_rows = db.execute(
        select(Budget.id, Budget.category_id, Budget.limit_amount, Category.name, Category.color)
        .join(Category, Category.id == Budget.category_id)
        .where(Budget.user_id == user_id, Budget.month == month)
        .order_by(func.lower(Category.name))
    ).all()

    return {
        "month": month,
        "total": money(sum(spent.values(), zero)),
        "byCategory": [
            {
                "categoryId": row.category_id,
                "name": row.name or uncategorized_name,
                "color": row.color or uncategorized_color,
                "total": money(row.total),
            }
            for row in spent_rows
        ],
        "budgets": [
            {
                "budgetId": row.id,
                "categoryId": row.category_id,
                "name": row.name,
                "color": row.color,
                "limitAmount": money(row.limit_amount),
                "spent": money(spent.get(row.category_id, zero)),
                "remaining": money(row.limit_amount - spent.get(row.category_id, zero)),
            }
            for row in budget_rows
        ],
    }
