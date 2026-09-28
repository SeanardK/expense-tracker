from flask import Blueprint, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.shared.db import session
from app.shared.http import failure, ok

blueprint = Blueprint("health", __name__)


@blueprint.get("/health")
def health() -> Response:
    try:
        session().execute(text("SELECT 1"))
    except SQLAlchemyError:
        return failure(503, "Database is unavailable.")
    return ok("Service is healthy.", {"status": "ok"})
