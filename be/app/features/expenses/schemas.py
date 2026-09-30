from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import (
    AfterValidator,
    BeforeValidator,
    Field,
    StrictInt,
    StrictStr,
    ValidationInfo,
    field_validator,
)

from app.shared.fields import parse_date, parse_money
from app.shared.ownership import max_id
from app.shared.validation import Input


def clean_note(value: str | None) -> str | None:
    note = (value or "").strip()
    if len(note) > 500:
        raise ValueError("Use at most 500 characters.")
    return note or None


Money = Annotated[Decimal, BeforeValidator(parse_money)]
Day = Annotated[date, BeforeValidator(parse_date)]
Note = Annotated[StrictStr | None, AfterValidator(clean_note)]


class ExpenseInput(Input):
    category_id: StrictInt
    amount: Money
    date: Day
    note: Note = None


class ExpenseUpdate(Input):
    category_id: StrictInt | None = None
    amount: Money | None = None
    date: Day | None = None
    note: Note = None

    @field_validator("amount", "date", mode="before")
    @classmethod
    def required_when_sent(cls, value: object) -> object:
        if value is None:
            raise ValueError("This cannot be empty.")
        return value


class ExpenseFilter(Input):
    start_date: Day | None = None
    end_date: Day | None = None
    category_id: int | None = Field(default=None, gt=0, le=max_id)
    page: int = Field(default=1, ge=1, le=max_id)
    limit: int = Field(default=20, ge=1, le=100)

    @field_validator("end_date")
    @classmethod
    def after_start(cls, value: date | None, info: ValidationInfo) -> date | None:
        start = info.data.get("start_date")
        if value and start and value < start:
            raise ValueError("Pick an end date after the start date.")
        return value
