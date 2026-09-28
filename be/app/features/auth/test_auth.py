from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import text

from app import create_app
from app.shared.auth import audience, issuer, public_endpoints
from conftest import Account, make_settings

SignUp = Callable[[str], Account]


def test_register_stores_a_hash_and_creates_categories(app: Flask, client: FlaskClient) -> None:
    response = client.post(
        "/api/auth/register", json={"email": " Demo.One@Example.test ", "password": "password123"}
    )
    assert response.status_code == 201
    data = response.get_json()["data"]
    assert data["user"]["email"] == "demo.one@example.test"
    assert data["accessToken"] and data["refreshToken"]
    with app.extensions["engine"].connect() as connection:
        stored = connection.execute(text("SELECT password_hash FROM users")).scalar_one()
        names = connection.execute(text("SELECT count(*) FROM categories WHERE is_predefined")).scalar_one()
        token = connection.execute(text("SELECT token_hash FROM refresh_tokens")).scalar_one()
    assert stored.startswith("$2b$")
    assert names == 6
    assert token != data["refreshToken"]


def test_register_refuses_a_duplicate_email(client: FlaskClient, sign_up: SignUp) -> None:
    sign_up("twice")
    response = client.post(
        "/api/auth/register", json={"email": "TWICE@example.test", "password": "password123"}
    )
    assert response.status_code == 409
    assert response.get_json()["code"] == "ERR_CONFLICT"


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "nope", "password": "short"},
        {"email": 5, "password": "x" * 73},
        {},
    ],
)
def test_register_names_every_invalid_field(client: FlaskClient, payload: dict[str, object]) -> None:
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 422
    assert set(response.get_json()["fields"]) == {"email", "password"}


@pytest.mark.parametrize("raw", ["not json", "[1]", ""])
def test_a_body_that_is_not_an_object_is_a_bad_request(client: FlaskClient, raw: str) -> None:
    response = client.post("/api/auth/login", data=raw, content_type="application/json")
    assert response.status_code == 400
    assert response.get_json()["code"] == "ERR_BAD_REQUEST"


def test_login_hides_which_part_was_wrong(client: FlaskClient, sign_up: SignUp) -> None:
    sign_up("login")
    good = client.post("/api/auth/login", json={"email": "LOGIN@example.test", "password": "password123"})
    wrong = client.post("/api/auth/login", json={"email": "login@example.test", "password": "wrong-one"})
    unknown = client.post("/api/auth/login", json={"email": "ghost@example.test", "password": "y" * 200})
    assert good.status_code == 200
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.get_json() == unknown.get_json()


def test_me_returns_the_signed_in_user(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("me")
    response = client.get("/api/auth/me", headers=account.headers)
    assert response.get_json()["data"]["email"] == "me@example.test"


def forge(secret: str, **claims: object) -> dict[str, str]:
    payload = {
        "sub": "1",
        "iss": issuer,
        "aud": audience,
        "exp": datetime.now(UTC) + timedelta(minutes=5),
        **claims,
    }
    return {"Authorization": f"Bearer {jwt.encode(payload, secret, algorithm='HS256')}"}


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer nonsense"},
        forge("x" * 40),
        forge(make_settings().jwt_secret, aud="someone-else"),
        forge(make_settings().jwt_secret, iss="someone-else"),
        forge(make_settings().jwt_secret, exp=datetime.now(UTC) - timedelta(minutes=1)),
        forge(make_settings().jwt_secret, sub="999999"),
    ],
)
def test_me_rejects_bad_credentials(client: FlaskClient, headers: dict[str, str]) -> None:
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401
    assert response.get_json()["code"] == "ERR_UNAUTHORIZED"


def test_every_private_route_refuses_anonymous_calls(app: Flask, client: FlaskClient) -> None:
    checked = 0
    for rule in app.url_map.iter_rules():
        if rule.endpoint in public_endpoints or rule.endpoint == "static":
            continue
        path = rule.rule.replace("<int:record_id>", "1").replace("<month>", "2026-01")
        for method in (rule.methods or set()) - {"HEAD", "OPTIONS"}:
            response = client.open(path, method=method, json={})
            assert response.status_code == 401, f"{method} {path}"
            checked += 1
    assert checked > 0


def test_sign_in_attempts_are_limited_per_address() -> None:
    client = create_app(make_settings(AUTH_RATE_LIMIT="2")).test_client()
    attempt = {"email": "a@example.test", "password": "wrong-one"}
    codes = [client.post("/api/auth/login", json=attempt).status_code for _ in range(3)]
    assert codes == [401, 401, 429]
    blocked = client.post("/api/auth/register", json=attempt)
    assert blocked.get_json()["code"] == "ERR_RATE_LIMITED"
