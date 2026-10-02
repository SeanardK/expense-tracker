import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.shared.config import load_settings
from app.shared.seed import demo_email, seed_demo_data


def test_fills_an_empty_database_once(app: Flask, client: FlaskClient) -> None:
    with Session(app.extensions["engine"]) as db:
        assert seed_demo_data(db, "demo-password") is True
        assert seed_demo_data(db, "demo-password") is False

    login = client.post("/api/auth/login", json={"email": demo_email, "password": "demo-password"})
    headers = {"Authorization": f"Bearer {login.get_json()['data']['accessToken']}"}
    expenses = client.get("/api/expenses", headers=headers).get_json()
    assert expenses["meta"]["total"] == 9
    assert all(item["note"].startswith("Demo:") for item in expenses["data"])
    this_month = client.get("/api/summary", headers=headers).get_json()["data"]
    assert len(this_month["byCategory"]) == 5
    assert len(client.get("/api/budgets", headers=headers).get_json()["data"]) == 3
    with app.extensions["engine"].connect() as connection:
        assert connection.execute(text("SELECT count(*) FROM users")).scalar_one() == 1


def test_seeding_is_off_by_default_and_needs_a_password() -> None:
    base = {"DATABASE_URL": "postgresql://u:p@h/db", "JWT_SECRET": "x" * 32}
    assert load_settings(base).run_seed is False
    for password in ("", "short"):
        with pytest.raises(RuntimeError, match="SEED_PASSWORD"):
            load_settings({**base, "RUN_SEED": "true", "SEED_PASSWORD": password})
