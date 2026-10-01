from collections.abc import Callable
from typing import Any

import pytest
from flask.testing import FlaskClient

from app.features.expenses.test_expenses import category_id
from app.shared.clock import current_month
from conftest import Account

SignUp = Callable[[str], Account]


def create(client: FlaskClient, account: Account, **payload: Any) -> Any:
    body = {"month": "2026-09", "limitAmount": "500000", **payload}
    body.setdefault("categoryId", category_id(client, account))
    return client.post("/api/budgets", json=body, headers=account.headers)


def listed(client: FlaskClient, account: Account, month: str | None = "2026-09") -> list[dict[str, Any]]:
    params = {"month": month} if month else {}
    response = client.get("/api/budgets", query_string=params, headers=account.headers)
    return list(response.get_json()["data"])


def test_one_budget_per_category_and_month(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("planner")
    first = create(client, account)
    assert first.status_code == 201
    assert first.get_json()["data"]["limitAmount"] == "500000.00"
    assert create(client, account).status_code == 409
    assert create(client, account, month="2026-10").status_code == 201
    assert [item["month"] for item in listed(client, account)] == ["2026-09"]


def test_list_defaults_to_the_current_month(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("now")
    create(client, account, month=current_month())
    assert len(listed(client, account, None)) == 1


@pytest.mark.parametrize(
    ("field", "value"),
    [("month", "2026-13"), ("month", "09-2026"), ("limitAmount", "0"), ("categoryId", 999999)],
)
def test_rejects_bad_values(client: FlaskClient, sign_up: SignUp, field: str, value: object) -> None:
    response = create(client, sign_up("sloppy"), **{field: value})
    assert response.status_code == 422
    assert field in response.get_json()["fields"]


def test_only_the_owner_can_change_or_delete(client: FlaskClient, sign_up: SignUp) -> None:
    owner, other = sign_up("mine"), sign_up("theirs")
    record = create(client, owner).get_json()["data"]["id"]
    path = f"/api/budgets/{record}"

    assert client.patch(path, json={"limitAmount": "1"}, headers=other.headers).status_code == 404
    assert client.delete(path, headers=other.headers).status_code == 404
    assert listed(client, owner)[0]["limitAmount"] == "500000.00"

    changed = client.patch(path, json={"limitAmount": "750000"}, headers=owner.headers)
    assert changed.get_json()["data"]["limitAmount"] == "750000.00"
    assert client.delete(path, headers=owner.headers).status_code == 200
    assert listed(client, owner) == []


def test_deleting_a_category_removes_its_budgets(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("tidy")
    pets = client.post(
        "/api/categories", json={"name": "Pets", "color": "#AA5500"}, headers=account.headers
    ).get_json()["data"]["id"]
    create(client, account, categoryId=pets)
    client.delete(f"/api/categories/{pets}", headers=account.headers)
    assert listed(client, account) == []
