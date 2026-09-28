import json
import logging
import time
import uuid
from typing import Any

from flask import Flask, Response, g, jsonify, request
from werkzeug.exceptions import HTTPException

logger = logging.getLogger("expense")

codes = {
    400: "ERR_BAD_REQUEST",
    401: "ERR_UNAUTHORIZED",
    403: "ERR_FORBIDDEN",
    404: "ERR_NOT_FOUND",
    405: "ERR_BAD_REQUEST",
    409: "ERR_CONFLICT",
    413: "ERR_TOO_LARGE",
    415: "ERR_BAD_REQUEST",
    422: "ERR_VALIDATION",
    429: "ERR_RATE_LIMITED",
    503: "ERR_UNAVAILABLE",
}


class ApiError(Exception):
    def __init__(self, status: int, message: str, fields: dict[str, str] | None = None) -> None:
        super().__init__(message)
        self.status = status
        self.message = message
        self.fields = fields


def ok(message: str, data: Any = None, status: int = 200, meta: dict[str, Any] | None = None) -> Response:
    body: dict[str, Any] = {"message": message, "data": data}
    if meta is not None:
        body["meta"] = meta
    response = jsonify(body)
    response.status_code = status
    return response


def failure(status: int, message: str, fields: dict[str, str] | None = None) -> Response:
    body: dict[str, Any] = {"message": message, "code": codes.get(status, "ERR_INTERNAL")}
    if fields:
        body["fields"] = fields
    response = jsonify(body)
    response.status_code = status
    return response


def register_http(app: Flask) -> None:
    @app.before_request
    def start_timer() -> None:
        g.request_id = str(uuid.uuid4())
        g.started = time.monotonic()

    @app.after_request
    def finish(response: Response) -> Response:
        response.headers["X-Request-Id"] = g.get("request_id", "")
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        logger.info(
            json.dumps(
                {
                    "requestId": g.get("request_id"),
                    "method": request.method,
                    "path": request.path,
                    "status": response.status_code,
                    "ms": round((time.monotonic() - g.get("started", time.monotonic())) * 1000),
                }
            )
        )
        return response

    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError) -> Response:
        return failure(error.status, error.message, error.fields)

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException) -> Response:
        status = error.code or 500
        messages = {404: "That address does not exist.", 429: "Too many requests. Try again in a minute."}
        return failure(status, messages.get(status, "The request could not be handled."))

    @app.errorhandler(Exception)
    def handle_unexpected(error: Exception) -> Response:
        logger.exception("request %s failed", g.get("request_id"), exc_info=error)
        return failure(500, "Something went wrong.")
