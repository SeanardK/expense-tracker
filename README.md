# Expense Tracker

A mobile app for logging daily spending in rupiah, setting monthly limits per category, and seeing where the money went.

## Features

- Register and sign in, with refresh token rotation and tokens kept in the device's secure storage
- Add, edit, and delete expenses with a category, date, and note
- Filter by this month, last month, or any date range, and by category
- Monthly overview with a spending split and budget status
- Budgets per category and month, marked when overspent
- Built in categories plus your own

## Tech stack

| Layer | Choice |
|---|---|
| App | React Native with Expo, TypeScript, NativeWind, React Navigation, TanStack Query |
| API | Flask, SQLAlchemy, Alembic |
| Database | PostgreSQL |
| Auth | JWT access token and rotating refresh token |
| Tests | pytest, Jest with React Native Testing Library |

## Layout

```
be/app/features   auth, categories, expenses, budgets, summary, health
be/app/shared     config, db, http, auth, limits, validation
fe/src/features   auth, dashboard, expenses, budgets, profile
fe/src/shared     api, tokenStorage, useAuth, navigation, ui, theme
```

Money is stored as `DECIMAL(12,2)` and travels as a string, never as a floating point number. Every route needs a token unless it is on a short public list, and another user's record answers 404.

## Run the API

```
cp .env.example .env
docker compose up -d --build
```

Replace `POSTGRES_PASSWORD` and `JWT_SECRET` in `.env` for anything but a local try. Use letters and digits in the database password, since it goes into a connection URL.

The API listens on http://localhost:5050/api. The first start creates the tables and, with `RUN_SEED=true`, a demo account for local use only: `demo@example.test` with the password in `SEED_PASSWORD` (`demo-password` by default).

## Run the app

You need Node 24 and an Android emulator or phone with Expo Go.

```
cd fe
npm install
npx expo start --android
```

The Android emulator reaches your computer at `10.0.2.2`, which is the default API address. For a phone on the same network:

1. Set `API_BIND=0.0.0.0` in the root `.env` and restart compose. Only do this on a network you trust, because traffic is plain HTTP.
2. Copy `fe/.env.example` to `fe/.env` and set `EXPO_PUBLIC_API_URL` to `http://<your computer's address>:5050`.

A release build needs the API behind HTTPS; Android blocks plain HTTP there.

## Use your own PostgreSQL

```
cp .env.external.example .env.external
docker compose -f docker-compose.external.yml --env-file .env.external up -d --build
```

`.env.external` is ignored by git.

1. Create an empty database and a user that owns it, and put the address in `DATABASE_URL`.
2. Generate a long random `JWT_SECRET`.
3. Back up the server, then start once with `RUN_MIGRATIONS=true`.
4. Leave `RUN_SEED=false`. Turning it on adds the demo account, only when there are no users yet.

Both switches default to `false`, and an empty database stays empty until you turn them on. Behind a reverse proxy, set `TRUST_PROXY=1` so rate limits see the client address.

## Tests

The API tests need a disposable PostgreSQL:

```
docker run -d --rm --name expense-test-db -p 5434:5432 -e POSTGRES_USER=expense -e POSTGRES_PASSWORD=expense -e POSTGRES_DB=expense_test postgres:17-alpine
cd be
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt
.venv/Scripts/python -m pytest
.venv/Scripts/ruff check .
.venv/Scripts/mypy .
```

On macOS or Linux the folder is `.venv/bin`. The tests erase the database they point at.

```
cd fe
npm test
npm run typecheck
npm run lint
```

## Known limitations

- Android only was tried; iOS has not been run.
- Rate limits are kept in memory, so the API runs as a single process.
- Custom categories share one icon.
- There is no offline use, password reset, currency choice, or export.
- Expo's build tooling reports three moderate `npm audit` findings; the offered fix is a breaking downgrade, so it is not applied.
