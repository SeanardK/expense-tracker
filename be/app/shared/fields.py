import re
from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import BeforeValidator

money_pattern = re.compile(r"\d{1,10}(\.\d{1,2})?")
date_pattern = re.compile(r"\d{4}-\d{2}-\d{2}")
month_pattern = re.compile(r"\d{4}-(0[1-9]|1[0-2])")
earliest = date(2000, 1, 1)
latest = date(2100, 12, 31)


def parse_money(value: object) -> Decimal:
    if not isinstance(value, str) or not money_pattern.fullmatch(value) or Decimal(value) <= 0:
        raise ValueError("Enter an amount above zero.")
    return Decimal(value)


def parse_date(value: object) -> date:
    if isinstance(value, str) and date_pattern.fullmatch(value):
        try:
            parsed = date.fromisoformat(value)
        except ValueError:
            parsed = None
        if parsed and earliest <= parsed <= latest:
            return parsed
    raise ValueError("Enter a real date as YYYY-MM-DD.")


def parse_month(value: object) -> str:
    if (
        isinstance(value, str)
        and month_pattern.fullmatch(value)
        and earliest.year <= int(value[:4]) <= latest.year
    ):
        return value
    raise ValueError("Enter a month as YYYY-MM.")


def money(value: Decimal) -> str:
    return f"{value:.2f}"


Money = Annotated[Decimal, BeforeValidator(parse_money)]
Day = Annotated[date, BeforeValidator(parse_date)]
Month = Annotated[str, BeforeValidator(parse_month)]
