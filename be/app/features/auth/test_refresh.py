from collections.abc import Callable

import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import text
from werkzeug.test import TestResponse

from conftest import Account

SignUp = Callable[[str], Account]


def refresh(client: FlaskClient, token: str) -> TestResponse:
    return client.post("/api/auth/refresh", json={"refreshToken": token})


def test_refresh_replaces_the_token(app: Flask, client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("rotate")
    response = refresh(client, account.refresh_token)
    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["refreshToken"] != account.refresh_token
    assert data["user"]["email"] == "rotate@example.test"
    with app.extensions["engine"].connect() as connection:
        linked = connection.execute(
            text("SELECT count(*) FROM refresh_tokens WHERE rotated_from IS NOT NULL")
        ).scalar_one()
    assert linked == 1


def test_a_spent_token_revokes_the_whole_session(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("replay")
    second = refresh(client, account.refresh_token).get_json()["data"]["refreshToken"]
    other = client.post(
        "/api/auth/login", json={"email": "replay@example.test", "password": "password123"}
    ).get_json()["data"]["refreshToken"]

    assert refresh(client, account.refresh_token).status_code == 401
    assert refresh(client, second).status_code == 401
    assert refresh(client, other).status_code == 200


def test_expired_and_unknown_tokens_are_refused(app: Flask, client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("stale")
    with app.extensions["engine"].begin() as connection:
        connection.execute(text("UPDATE refresh_tokens SET expires_at = now() - interval '1 second'"))
    for token in (account.refresh_token, "made-up"):
        response = refresh(client, token)
        assert response.status_code == 401
        assert response.get_json()["code"] == "ERR_UNAUTHORIZED"


@pytest.mark.parametrize("path", ["/api/auth/refresh", "/api/auth/logout"])
def test_a_missing_token_is_a_validation_error(client: FlaskClient, path: str) -> None:
    response = client.post(path, json={})
    assert response.status_code == 422
    assert "refreshToken" in response.get_json()["fields"]


def test_logout_ends_the_session(client: FlaskClient, sign_up: SignUp) -> None:
    account = sign_up("leaver")
    response = client.post("/api/auth/logout", json={"refreshToken": account.refresh_token})
    assert response.get_json() == {"message": "Signed out.", "data": None}
    assert refresh(client, account.refresh_token).status_code == 401
    again = client.post("/api/auth/logout", json={"refreshToken": account.refresh_token})
    assert again.status_code == 200
