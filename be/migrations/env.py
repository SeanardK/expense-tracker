from alembic import context
from sqlalchemy import create_engine

from app.shared.models import Base

url = context.config.get_main_option("sqlalchemy.url")
if not url:
    from app.shared.config import load_settings

    url = load_settings().database_url

engine = create_engine(url)
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
engine.dispose()
