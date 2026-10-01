import logging

from flask import Flask
from werkzeug.middleware.proxy_fix import ProxyFix

from app.features.auth.routes import blueprint as auth
from app.features.budgets.routes import blueprint as budgets
from app.features.categories.routes import blueprint as categories
from app.features.expenses.routes import blueprint as expenses
from app.features.health.routes import blueprint as health
from app.features.summary.routes import blueprint as summary
from app.shared.auth import register_guard
from app.shared.config import Settings, load_settings
from app.shared.db import init_db
from app.shared.http import register_http
from app.shared.limits import register_limits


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
    register_guard(app)
    for blueprint in (health, auth, categories, expenses, budgets, summary):
        app.register_blueprint(blueprint, url_prefix=f"/api{blueprint.url_prefix or ''}")
    register_limits(app, settings)
    return app
