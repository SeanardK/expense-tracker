from collections.abc import Callable
from typing import Any

from flask.testing import FlaskClient

from app.features.expenses.test_expenses import add, category_id
from app.shared.clock import current_month
from conftest import Account

SignUp = Callable[[str], Account]


def summary(client: FlaskClient, account: Account, month: str = "2026-02") -> Any:
    return client.get(f"/api/summary/{month}", headers=account.headers).get_json()["data"]


def test_an_empty_month_is_zero(client: FlaskClient, sign_up: SignUp) -> None:
    assert summary(client, sign_up("empty")) == {
        "month": "2026-02",
        "total": "0.00",
        "byCategory": [],
        "budgets": [],
    }


def test_totals_by_category_and_against_budgets(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("report")
    food = category_id(client, account, "Food")
    transport = category_id(client, account, "Transport")
    health = category_id(client, account, "Health")
    for amount, day, category in [
        ("1000", "2026-02-01", food),
        ("2000.50", "2026-02-28", food),
        ("9000", "2026-02-10", transport),
        ("500", "2026-01-31", food),
        ("500", "2026-03-01", food),
    ]:
        add(client, account, amount=amount, date=day, categoryId=category)
    for category, limit in [(food, "2500"), (health, "100000")]:
        client.post(
            "/api/budgets",
            json={"categoryId": category, "month": "2026-02", "limitAmount": limit},
            headers=account.headers,
        )
    add(client, sign_up("noise"), amount="777777", date="2026-02-05")

    data = summary(client, account)

    assert data["total"] == "12000.50"
    assert [(row["name"], row["total"]) for row in data["byCategory"]] == [
        ("Transport", "9000.00"),
        ("Food", "3000.50"),
    ]
    assert [(row["name"], row["spent"], row["remaining"]) for row in data["budgets"]] == [
        ("Food", "3000.50", "-500.50"),
        ("Health", "0.00", "100000.00"),
    ]


def test_spending_without_a_category_is_grouped(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("loose")
    record = add(client, account, date="2026-02-02").get_json()["data"]["id"]
    client.patch(f"/api/expenses/{record}", json={"categoryId": None}, headers=account.headers)
    assert summary(client, account)["byCategory"] == [
        {"categoryId": None, "name": "Uncategorized", "color": "#8A8F98", "total": "25000.00"}
    ]


def test_defaults_to_the_current_month_and_checks_the_path(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("path")
    current = client.get("/api/summary", headers=account.headers)
    assert current.get_json()["data"]["month"] == current_month()
    bad = client.get("/api/summary/2026-99", headers=account.headers)
    assert bad.status_code == 422
    assert "month" in bad.get_json()["fields"]
