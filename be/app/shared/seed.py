from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.features.auth.models import User
from app.features.auth.service import create_user
from app.features.budgets.models import Budget
from app.features.categories.models import Category
from app.features.expenses.models import Expense
from app.shared.clock import current_month, now

demo_email = "demo@example.test"

demo_expenses = [
    ("Food", "45000", 0, "Demo: lunch"),
    ("Food", "28000", 1, "Demo: coffee and bread"),
    ("Transport", "22000", 1, "Demo: ride to the office"),
    ("Utilities", "350000", 3, "Demo: electricity"),
    ("Food", "132500", 5, "Demo: groceries"),
    ("Entertainment", "55000", 8, "Demo: cinema"),
    ("Health", "90000", 12, "Demo: pharmacy"),
    ("Transport", "150000", 35, "Demo: fuel"),
    ("Food", "210000", 40, "Demo: groceries"),
]

demo_budgets = [("Food", "1500000"), ("Transport", "400000"), ("Utilities", "300000")]


def demo_date(today: date, age: int) -> date:
    day = today - timedelta(days=age)
    return max(day, today.replace(day=1)) if age < 30 else day


def seed_demo_data(db: Session, password: str) -> bool:
    if db.scalar(select(User.id).limit(1)) is not None:
        return False
    user = create_user(db, demo_email, password)
    categories = {row.name: row.id for row in db.scalars(select(Category).where(Category.user_id == user.id))}
    today = now().date()
    db.add_all(
        Expense(
            user_id=user.id,
            category_id=categories[name],
            amount=Decimal(amount),
            date=demo_date(today, age),
            note=note,
        )
        for name, amount, age, note in demo_expenses
    )
    db.add_all(
        Budget(
            user_id=user.id,
            category_id=categories[name],
            month=current_month(),
            limit_amount=Decimal(limit),
        )
        for name, limit in demo_budgets
    )
    db.commit()
    return True
