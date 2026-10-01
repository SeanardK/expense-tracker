from flask import Blueprint, Response

from app.features.summary.service import monthly_summary
from app.shared.auth import current_user_id
from app.shared.clock import current_month
from app.shared.db import session
from app.shared.fields import parse_month
from app.shared.http import ApiError, ok

blueprint = Blueprint("summary", __name__, url_prefix="/summary")


def summary_of(month: str) -> Response:
    return ok("Summary ready.", monthly_summary(session(), current_user_id(), month))


@blueprint.get("")
def current_summary() -> Response:
    return summary_of(current_month())


@blueprint.get("/<month>")
def month_summary(month: str) -> Response:
    try:
        checked = parse_month(month)
    except ValueError as error:
        raise ApiError(422, "Check the highlighted fields.", {"month": str(error)}) from None
    return summary_of(checked)
