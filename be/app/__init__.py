import logging

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from app.features.health.routes import blueprint as health
from app.shared.config import Settings, load_settings
from app.shared.db import init_db
from app.shared.http import register_http


def create_app(settings: Settings | None = None) -> Flask:
    settings = settings or load_settings()
    logging.basicConfig(level=settings.log_level, format="%(message)s")

    app = Flask(__name__)
    app.config["SETTINGS"] = settings
    app.config["MAX_CONTENT_LENGTH"] = 20 * 1024
    app.json.sort_keys = False  # type: ignore[attr-defined]
    if settings.trust_proxy:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=settings.trust_proxy)  # type: ignore[method-assign]

    init_db(app, settings.database_url)
    register_http(app)
    app.register_blueprint(health, url_prefix="/api")
    return app
