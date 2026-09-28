from pathlib import Path

from alembic import command
from alembic.config import Config

from app.shared.config import load_settings

root = Path(__file__).resolve().parents[2]


def upgrade(url: str) -> None:
    config = Config()
    config.set_main_option("script_location", str(root / "migrations"))
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    command.upgrade(config, "head")


if __name__ == "__main__":
    settings = load_settings()
    if settings.run_migrations:
        upgrade(settings.database_url)
