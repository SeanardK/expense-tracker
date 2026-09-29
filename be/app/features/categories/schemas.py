import re

from pydantic import StrictStr, field_validator

from app.shared.validation import Input

color_pattern = re.compile(r"#[0-9A-Fa-f]{6}")


class CategoryInput(Input):
    name: StrictStr
    color: StrictStr

    @field_validator("name")
    @classmethod
    def check_name(cls, value: str) -> str:
        name = value.strip()
        if not 1 <= len(name) <= 100:
            raise ValueError("Use 1 to 100 characters.")
        return name

    @field_validator("color")
    @classmethod
    def check_color(cls, value: str) -> str:
        if not color_pattern.fullmatch(value):
            raise ValueError("Use a colour like #3E8FB0.")
        return value.upper()
