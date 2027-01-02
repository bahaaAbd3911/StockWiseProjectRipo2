# StockWise: Backend

The API of StockWise, written in **Go** with a **PostgreSQL** database. One
installation runs many stores, and each store sees only its own data.

## Run it

You need **Docker Desktop** and **Node.js**.

**Easiest (Windows):** use the files in the main folder.

| Double-click | What it does |
|---|---|
| `Setup StockWise.cmd` | prepares a new PC (once) |
| `Start StockWise.cmd` | starts the database, the API and the website |
| `Backup StockWise.cmd` | saves the data, pictures and settings in one zip |

**By hand:**

1. Copy `.env.example` to `.env`. Fill in `DEV_DB_PASSWORD` (letters and
   digits) and `JWT_SECRET` (at least 32 random characters).
2. Start the database and the API, then create the tables:

   ```
   cd backend
   docker compose -f docker-compose.dev.yml up -d
   docker compose -f docker-compose.dev.yml exec api go run ./cmd/migrate up
   ```

3. Check it: http://localhost:8080/api/health should say `"status":"ok"`.
4. Start the [website](../Front-End/README.md).

**Make yourself the store owner:** register in the shop, then run this with
your e-mail, and sign in again:

```
docker compose -f docker-compose.dev.yml exec db psql -U postgres -d ecommerce -c "UPDATE users SET role='super_admin' WHERE email='you@example.com'"
```

(With `CLOUD_DATABASE_URL` set, the API uses that database instead of the
local one.)

## Commands

Run them in the `backend` folder.

| Need | Command |
|---|---|
| use changed Go code | `docker compose -f docker-compose.dev.yml restart api` |
| see the log, and e-mails when they are not really sent | `docker compose -f docker-compose.dev.yml logs -f api` |
| update the database after a `git pull` | `docker compose -f docker-compose.dev.yml exec api go run ./cmd/migrate up` |
| stop (the data is kept) | `docker compose -f docker-compose.dev.yml stop` |
| run the tests (needs Go) | `go test ./...` |

The end-to-end tests in `tests/` also need `INTEGRATION_DATABASE_URL`, the
address of any PostgreSQL server. They create their own database and delete it.

## Folders

| Folder | What is in it |
|---|---|
| `cmd/` | the programs: `api`, `migrate` (database updates), `platform` (creates a platform admin) |
| `internal/routes` | every address of the API, in one file |
| `internal/handlers` | reads the request and sends the answer |
| `internal/services` | the rules of the shop |
| `internal/repository` | the database queries |
| `migrations/` | the database changes, in order |
| `tests/` | end-to-end tests |
| `deploy/` | files for a real server |

A request goes: **routes → handlers → services → repository → database**.

## Settings

Every setting is explained in `.env.example`. Never share or upload `.env`: it
holds the passwords.

## Put it on a server

1. Point your domain and `*.your-domain` at the server, and install Docker.
2. Copy `.env.production.example` to `.env.production` and fill it in.
3. Start everything, then create the platform admin:

   ```
   docker compose --env-file .env.production up -d --build
   docker compose --env-file .env.production exec api /app/platform create-admin -email you@example.com
   ```

4. Open `https://admin.your-domain` and create the first store.

If a setting is missing or unsafe, the API does not start and its log says what
to fix.
