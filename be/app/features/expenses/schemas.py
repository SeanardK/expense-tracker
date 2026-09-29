from datetime import date
from decimal import Decimal
from typing import Annotated

from pydantic import AfterValidator, BeforeValidator, StrictInt, StrictStr

from app.shared.fields import parse_date, parse_money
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
