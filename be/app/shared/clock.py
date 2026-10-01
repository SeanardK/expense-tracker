from datetime import UTC, datetime


def now() -> datetime:
    return datetime.now(UTC)


def timestamp(value: datetime) -> str:
    return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def current_month() -> str:
    return now().strftime("%Y-%m")
