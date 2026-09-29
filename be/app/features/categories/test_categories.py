from collections.abc import Callable
from typing import Any

from flask.testing import FlaskClient

from conftest import Account

SignUp = Callable[[str], Account]


def names(client: FlaskClient, account: Account) -> list[str]:
    response = client.get("/api/categories", headers=account.headers)
    return [item["name"] for item in response.get_json()["data"]]


def create(client: FlaskClient, account: Account, **payload: Any) -> Any:
    return client.post(
        "/api/categories", json={"name": "Pets", "color": "#aa5500", **payload}, headers=account.headers
    )


def test_lists_built_in_categories_first(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("list")
    create(client, account, name="Aquarium")
    assert names(client, account) == [
        "Entertainment",
        "Food",
        "Health",
        "Other",
        "Transport",
        "Utilities",
        "Aquarium",
    ]


def test_creates_a_trimmed_category_for_one_user_only(client: FlaskClient, sign_up: SignUp) -> None:
    owner, other = sign_up("owner"), sign_up("other")
    response = create(client, owner, name="  Pets ")
    assert response.status_code == 201
    assert response.get_json()["data"] == {
        "id": response.get_json()["data"]["id"],
        "name": "Pets",
        "color": "#AA5500",
        "isPredefined": False,
    }
    assert "Pets" not in names(client, other)
    assert create(client, other).status_code == 201


def test_names_are_unique_without_regard_to_case(client: FlaskClient, sign_up: SignUp) -> None:
    response = create(client, sign_up("dup"), name="food")
    assert response.status_code == 409


def test_rejects_unusable_input(client: FlaskClient, sign_up: SignUp) -> None:
    response = create(client, sign_up("bad"), name="  ", color="red")
    assert response.status_code == 422
    assert set(response.get_json()["fields"]) == {"name", "color"}


def test_deletes_only_own_custom_categories(client: FlaskClient, sign_up: SignUp) -> None:
    owner, other = sign_up("keeper"), sign_up("intruder")
    custom = create(client, owner).get_json()["data"]["id"]
    built_in = client.get("/api/categories", headers=owner.headers).get_json()["data"][0]["id"]

    assert client.delete(f"/api/categories/{custom}", headers=other.headers).status_code == 404
    assert client.delete(f"/api/categories/{built_in}", headers=owner.headers).status_code == 403
    assert client.delete("/api/categories/99999999999", headers=owner.headers).status_code == 404
    assert "Pets" in names(client, owner)

    assert client.delete(f"/api/categories/{custom}", headers=owner.headers).status_code == 200
    assert "Pets" not in names(client, owner)


def test_writes_are_limited_per_user(sign_up: SignUp) -> None:
    from app import create_app
    from conftest import make_settings

    limited = create_app(make_settings(WRITE_RATE_LIMIT="2")).test_client()
    first, second = sign_up("busy"), sign_up("calm")
    codes = [create(limited, first, name=f"c{index}").status_code for index in range(3)]
    assert codes == [201, 201, 429]
    assert create(limited, second, name="mine").status_code == 201
    assert limited.get("/api/categories", headers=first.headers).status_code == 200
