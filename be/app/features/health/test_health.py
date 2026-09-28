from flask.testing import FlaskClient

from app import create_app
from conftest import make_settings


def test_reports_healthy(client: FlaskClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json == {"message": "Service is healthy.", "data": {"status": "ok"}}


def test_reports_an_unreachable_database() -> None:
    settings = make_settings(DATABASE_URL="postgresql://expense:expense@localhost:1/expense")
    response = create_app(settings).test_client().get("/api/health")
    assert response.status_code == 503
    assert response.json == {"message": "Database is unavailable.", "code": "ERR_UNAVAILABLE"}
