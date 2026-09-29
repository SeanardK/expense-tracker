import re

from pydantic import StrictStr, field_validator

from app.shared.validation import Input

email_pattern = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


def normalise_email(value: str) -> str:
    email = value.strip().lower()
    if len(email) > 254 or not email_pattern.fullmatch(email):
        raise ValueError("Enter a valid email address.")
    return email


class RegisterInput(Input):
    email: StrictStr
    password: StrictStr

    @field_validator("email")
    @classmethod
    def check_email(cls, value: str) -> str:
        return normalise_email(value)

    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        if not 8 <= len(value.encode()) <= 72:
            raise ValueError("Use 8 to 72 characters.")
        return value


class LoginInput(Input):
    email: StrictStr
    password: StrictStr

    @field_validator("email")
    @classmethod
    def lower(cls, value: str) -> str:
        return value.strip().lower()


class RefreshInput(Input):
    refresh_token: StrictStr
