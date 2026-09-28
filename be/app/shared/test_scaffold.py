import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import text

from app.shared.auth import sign_access_token
from app.shared.config import load_settings
from app.shared.db import session


def test_unknown_address_uses_the_error_envelope(client: FlaskClient) -> None:
    response = client.get("/api/nope")
    assert response.status_code == 404
    assert response.json == {"message": "That address does not exist.", "code": "ERR_NOT_FOUND"}
    assert response.headers["X-Request-Id"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"


def test_unexpected_errors_hide_their_detail(app: Flask) -> None:
    @app.get("/boom")
    def boom() -> str:
        raise RuntimeError("secret detail")

    token = sign_access_token(1, app.config["SETTINGS"].jwt_secret)
    response = app.test_client().get("/boom", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 500
    assert response.json == {"message": "Something went wrong.", "code": "ERR_INTERNAL"}


def test_database_session_works(app: Flask) -> None:
    with app.app_context():
        assert session().execute(text("SELECT 1")).scalar_one() == 1


def test_settings_name_what_is_missing() -> None:
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        load_settings({})


def test_plain_postgres_urls_pick_the_driver() -> None:
    settings = load_settings({"DATABASE_URL": "postgresql://user:pass@host/db", "JWT_SECRET": "x" * 32})
    assert settings.database_url == "postgresql+psycopg2://user:pass@host/db"
