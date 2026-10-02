import os
from collections.abc import Mapping
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator


class Settings(BaseModel):
    database_url: str = Field(min_length=1)
    jwt_secret: str = Field(min_length=32)
    auth_rate_limit: int = Field(default=10, gt=0)
    write_rate_limit: int = Field(default=30, gt=0)
    run_migrations: bool = False
    run_seed: bool = False
    seed_password: str = ""
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    trust_proxy: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def seeding_needs_a_password(self) -> "Settings":
        if self.run_seed and len(self.seed_password) < 8:
            raise ValueError("SEED_PASSWORD needs at least 8 characters when RUN_SEED is true")
        return self

    @field_validator("database_url")
    @classmethod
    def use_psycopg2(cls, value: str) -> str:
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg2://", 1)
        return value


def load_settings(source: Mapping[str, str] | None = None) -> Settings:
    values = os.environ if source is None else source
    picked = {name: values[name.upper()] for name in Settings.model_fields if values.get(name.upper())}
    try:
        return Settings.model_validate(picked)
    except ValidationError as error:
        problems = "; ".join(
            f"{str(item['loc'][0]).upper()}: {item['msg']}" if item["loc"] else item["msg"]
            for item in error.errors()
        )
        raise RuntimeError(f"Invalid environment. {problems}") from None
