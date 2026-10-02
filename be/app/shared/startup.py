from sqlalchemy.orm import Session

from app.shared.config import load_settings
from app.shared.db import make_engine
from app.shared.migrate import upgrade
from app.shared.seed import seed_demo_data


def prepare() -> None:
    settings = load_settings()
    if settings.run_migrations:
        upgrade(settings.database_url)
    if settings.run_seed:
        engine = make_engine(settings.database_url)
        with Session(engine) as db:
            if seed_demo_data(db, settings.seed_password):
                print("demo data added")
        engine.dispose()


if __name__ == "__main__":
    prepare()
