from collections.abc import Callable
from typing import Any

import pytest
from flask.testing import FlaskClient

from app.features.expenses.test_expenses import add, category_id
from conftest import Account

SignUp = Callable[[str], Account]


def listing(client: FlaskClient, account: Account, **params: Any) -> Any:
    return client.get("/api/expenses", query_string=params, headers=account.headers)


def test_empty_list_has_zero_total(client: FlaskClient, sign_up: SignUp) -> None:
    response = listing(client, sign_up("fresh"))
    assert response.get_json() == {
        "message": "Expenses found.",
        "data": [],
        "meta": {"page": 1, "limit": 20, "total": 0, "totalAmount": "0.00"},
    }


def test_pages_newest_first_and_totals_every_match(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("pager")
    for amount, day in [("1000", "2026-09-01"), ("2000", "2026-09-03"), ("3000", "2026-09-03")]:
        add(client, account, amount=amount, date=day)
    add(client, sign_up("noise"), amount="999999")

    first = listing(client, account, limit=2).get_json()
    second = listing(client, account, limit=2, page=2).get_json()

    assert [item["amount"] for item in first["data"]] == ["3000.00", "2000.00"]
    assert [item["amount"] for item in second["data"]] == ["1000.00"]
    assert first["meta"] == {"page": 1, "limit": 2, "total": 3, "totalAmount": "6000.00"}


def test_filters_by_inclusive_dates_and_category(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("filter")
    transport = category_id(client, account, "Transport")
    add(client, account, amount="1000", date="2026-08-31")
    add(client, account, amount="2000", date="2026-09-01")
    add(client, account, amount="3000", date="2026-09-30", categoryId=transport)
    add(client, account, amount="4000", date="2026-10-01")

    september = listing(client, account, startDate="2026-09-01", endDate="2026-09-30").get_json()
    assert september["meta"]["totalAmount"] == "5000.00"
    only_transport = listing(client, account, categoryId=transport).get_json()
    assert [item["amount"] for item in only_transport["data"]] == ["3000.00"]


@pytest.mark.parametrize(
    ("params", "field"),
    [
        ({"startDate": "yesterday"}, "startDate"),
        ({"startDate": "2026-09-02", "endDate": "2026-09-01"}, "endDate"),
        ({"limit": "101"}, "limit"),
        ({"limit": "0"}, "limit"),
        ({"page": "x"}, "page"),
        ({"categoryId": "food"}, "categoryId"),
    ],
)
def test_rejects_bad_filters(
    client: FlaskClient, sign_up: SignUp, params: dict[str, str], field: str
) -> None:
    response = listing(client, sign_up("strict"), **params)
    assert response.status_code == 422
    assert field in response.get_json()["fields"]
