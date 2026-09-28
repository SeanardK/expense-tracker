from flask import Flask, current_app, g
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session


class Base(DeclarativeBase):
    pass


def make_engine(url: str) -> Engine:
    return create_engine(
        url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 5, "options": "-c statement_timeout=10000 -c timezone=UTC"},
    )


def session() -> Session:
    if "session" not in g:
        g.session = Session(current_app.extensions["engine"], expire_on_commit=False)
    current: Session = g.session
    return current


def init_db(app: Flask, url: str) -> None:
    app.extensions["engine"] = make_engine(url)

    @app.teardown_appcontext
    def close_session(_: BaseException | None) -> None:
        current: Session | None = g.pop("session", None)
        if current is not None:
            current.close()
