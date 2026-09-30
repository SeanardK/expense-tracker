from collections.abc import Callable
from typing import Any

import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import text

from app.features.expenses.test_expenses import add
from conftest import Account

SignUp = Callable[[str], Account]


def patch(client: FlaskClient, account: Account, record: int, **payload: Any) -> Any:
    return client.patch(f"/api/expenses/{record}", json=payload, headers=account.headers)


def test_changes_only_what_is_sent(app: Flask, client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("editor")
    original = add(client, account, note="Demo lunch").get_json()["data"]
    with app.extensions["engine"].begin() as connection:
        connection.execute(text("UPDATE expenses SET updated_at = '2026-01-01'"))

    response = patch(client, account, original["id"], amount="30000")

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["amount"] == "30000.00"
    assert data["note"] == "Demo lunch"
    assert data["categoryId"] == original["categoryId"]
    assert data["date"] == original["date"]
    assert not data["updatedAt"].startswith("2026-01-01")


def test_note_and_category_can_be_cleared(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("cleaner")
    record = add(client, account, note="Demo lunch").get_json()["data"]["id"]
    data = patch(client, account, record, note=None, categoryId=None).get_json()["data"]
    assert data["note"] is None
    assert data["categoryId"] is None


@pytest.mark.parametrize(
    ("field", "value"), [("amount", None), ("date", None), ("amount", "0"), ("categoryId", 999999)]
)
def test_rejects_bad_changes(client: FlaskClient, sign_up: SignUp, field: str, value: object) -> None:
    account = sign_up("wrong")
    record = add(client, account).get_json()["data"]["id"]
    response = patch(client, account, record, **{field: value})
    assert response.status_code == 422
    assert field in response.get_json()["fields"]


def test_identifiers_cannot_be_written(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("sneaky")
    record = add(client, account).get_json()["data"]["id"]
    data = patch(client, account, record, id=999, userId=999, createdAt="2000-01-01").get_json()["data"]
    assert data["id"] == record
    assert not data["createdAt"].startswith("2000")


def test_only_the_owner_can_change_or_delete(client: FlaskClient, sign_up: SignUp) -> None:
    owner, other = sign_up("mine"), sign_up("theirs")
    record = add(client, owner).get_json()["data"]["id"]
    path = f"/api/expenses/{record}"

    assert patch(client, other, record, amount="1").status_code == 404
    assert client.delete(path, headers=other.headers).status_code == 404
    assert client.delete(path).status_code == 401
    assert client.get(path, headers=owner.headers).get_json()["data"]["amount"] == "25000.00"

    removed = client.delete(path, headers=owner.headers)
    assert removed.get_json() == {"message": "Expense deleted.", "data": None}
    assert client.get(path, headers=owner.headers).status_code == 404
