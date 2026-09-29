from collections.abc import Callable
from typing import Any

import pytest
from flask.testing import FlaskClient

from conftest import Account

SignUp = Callable[[str], Account]


def category_id(client: FlaskClient, account: Account, name: str = "Food") -> int:
    rows = client.get("/api/categories", headers=account.headers).get_json()["data"]
    return int(next(row["id"] for row in rows if row["name"] == name))


def add(client: FlaskClient, account: Account, **payload: Any) -> Any:
    body = {"amount": "25000", "date": "2026-09-15", **payload}
    body.setdefault("categoryId", category_id(client, account))
    return client.post("/api/expenses", json=body, headers=account.headers)


def test_creates_and_reads_an_expense(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("spender")
    created = add(client, account, amount="12500.5", note="  Demo lunch ")
    assert created.status_code == 201
    data = created.get_json()["data"]
    assert data["amount"] == "12500.50"
    assert data["date"] == "2026-09-15"
    assert data["note"] == "Demo lunch"
    assert data["createdAt"].endswith("Z")
    found = client.get(f"/api/expenses/{data['id']}", headers=account.headers)
    assert found.get_json()["data"] == data


def test_blank_note_becomes_null(client: FlaskClient, sign_up: SignUp) -> None:
    assert add(client, sign_up("quiet"), note="   ").get_json()["data"]["note"] is None


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("amount", "0"),
        ("amount", "-5"),
        ("amount", "1.234"),
        ("amount", "12345678901"),
        ("amount", 25000),
        ("date", "2026-02-30"),
        ("date", "15-09-2026"),
        ("date", "1999-12-31"),
        ("note", "x" * 501),
        ("categoryId", "1"),
        ("categoryId", 999999),
    ],
)
def test_rejects_bad_values(client: FlaskClient, sign_up: SignUp, field: str, value: object) -> None:
    response = add(client, sign_up("careless"), **{field: value})
    assert response.status_code == 422
    assert field in response.get_json()["fields"]


def test_another_users_category_and_expense_stay_private(client: FlaskClient, sign_up: SignUp) -> None:
    owner, other = sign_up("owner"), sign_up("other")
    stolen = add(client, other, categoryId=category_id(client, owner))
    assert stolen.status_code == 422

    expense = add(client, owner).get_json()["data"]["id"]
    peek = client.get(f"/api/expenses/{expense}", headers=other.headers)
    assert peek.status_code == 404
    assert peek.get_json()["code"] == "ERR_NOT_FOUND"


def test_deleting_a_category_keeps_its_expenses(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("tidy")
    pets = client.post(
        "/api/categories", json={"name": "Pets", "color": "#AA5500"}, headers=account.headers
    ).get_json()["data"]["id"]
    expense = add(client, account, categoryId=pets).get_json()["data"]["id"]
    client.delete(f"/api/categories/{pets}", headers=account.headers)
    found = client.get(f"/api/expenses/{expense}", headers=account.headers)
    assert found.get_json()["data"]["categoryId"] is None
