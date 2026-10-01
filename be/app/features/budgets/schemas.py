from pydantic import StrictInt

from app.shared.fields import Money, Month
from app.shared.validation import Input


class BudgetInput(Input):
    category_id: StrictInt
    month: Month
    limit_amount: Money


class BudgetUpdate(Input):
    limit_amount: Money


class BudgetFilter(Input):
    month: Month | None = None
