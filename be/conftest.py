import os
from collections.abc import Callable, Iterator
from dataclasses import dataclass

import pytest
from flask import Flask
from flask.testing import FlaskClient
from sqlalchemy import create_engine, text

from app import create_app
from app.shared.config import Settings, load_settings
from app.shared.migrate import upgrade
from app.shared.models import Base

database_url = os.environ.get("TEST_DATABASE_URL", "postgresql://expense:expense@localhost:5434/expense_test")


def make_settings(**overrides: str) -> Settings:
    values = {
        "DATABASE_URL": database_url,
        "JWT_SECRET": "test-only-secret-that-is-long-enough-1234",
        "AUTH_RATE_LIMIT": "1000",
        "WRITE_RATE_LIMIT": "1000",
        "LOG_LEVEL": "CRITICAL",
        **overrides,
    }
    return load_settings(values)


@dataclass
class Account:
    id: int
    headers: dict[str, str]
    refresh_token: str


@pytest.fixture(scope="session", autouse=True)
def schema() -> None:
    url = make_settings().database_url
    engine = create_engine(url)
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
    engine.dispose()
    upgrade(url)


@pytest.fixture
def app() -> Iterator[Flask]:
    application = create_app(make_settings())
    application.testing = True
    yield application
    engine = application.extensions["engine"]
    tables = ", ".join(table.name for table in Base.metadata.sorted_tables)
    with engine.begin() as connection:
        connection.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    engine.dispose()


@pytest.fixture
def client(app: Flask) -> FlaskClient:
    return app.test_client()


@pytest.fixture
def sign_up(client: FlaskClient) -> Callable[[str], Account]:
    def create(name: str) -> Account:
        response = client.post(
            "/api/auth/register", json={"email": f"{name}@example.test", "password": "password123"}
        )
        assert response.status_code == 201, response.json
        data = response.get_json()["data"]
        return Account(
            id=data["user"]["id"],
            headers={"Authorization": f"Bearer {data['accessToken']}"},
            refresh_token=data["refreshToken"],
        )

    return create
