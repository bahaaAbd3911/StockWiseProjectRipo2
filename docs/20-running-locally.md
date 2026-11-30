# 20. Running it on your computer

## Requirements

- Go (the version in `backend/go.mod`)
- Node.js and npm
- PostgreSQL, running locally (or a cloud database such as Neon)

## The recommended setup: database and API in Docker

`backend/docker-compose.dev.yml` runs **PostgreSQL 18 and the Go API** in
Docker; only the React app runs on Windows. This setup has three advantages:

- nothing to install but Docker;
- the same PostgreSQL as production and CI;
- the API's database queries stay inside Docker's network, so they never
  hit the Windows localhost stalls described below. On this project's PC,
  requests took 4–6 ms instead of 0.3–2.5 s.

```powershell
cd backend
# once: add to .env
#   DEV_DB_PASSWORD=<random letters and digits>
#   DATABASE_URL=postgres://postgres:<that password>@localhost:5433/ecommerce?sslmode=disable
docker compose -f docker-compose.dev.yml up -d    # database + API (both restart after a reboot)
go run ./cmd/migrate up                           # create / update the tables

# in a second terminal
cd Front-End
npm install
npm run dev                                       # the shop on http://localhost:5173
```

**The easy way: double-click `Start StockWise.cmd`** in the project folder.
It starts Docker Desktop if needed, then the database and the API, waits
until the API answers, starts the website in its own window (close that
window to stop it) and opens the browser. It's safe to run again: it only
starts what isn't running. When the website's packages changed (for
example after `git pull` brought a Dependabot update), it installs the new
versions before starting the website. If something fails, it says what to do. It
needs no settings change, because the `.cmd` file runs
`start-stockwise.ps1` with the execution policy relaxed for that one run.

Two more double-click files sit next to it:

| File | What it does |
|---|---|
| `Backup StockWise.cmd` | writes **one zip** to `backups\`. It contains the database (checked readable before it is kept), the uploaded images, and a copy of `backend\.env`. **The zip contains passwords and customer data:** keep it private. `backups/` is ignored by git |
| `Setup StockWise.cmd` | prepares a PC, see the steps below |

What the setup does, in order:

1. Checks that Docker and Node.js are there.
2. Asks for a backup zip in a file dialog. Cancel gives an empty shop.
3. Takes `backend\.env` from the backup, or creates one with new random
   passwords. An existing `.env` is kept.
4. Restores the database and images. It first recreates the
   `stockwise_app` role, which backups don't contain.
5. Brings the database up to the current version and starts everything.

**It never overwrites a database that already has data unless you type
`replace`.** All three files were tested on 2026-11-30:

- a restore into a copy;
- the refusal to overwrite;
- an empty setup with a generated `.env`.

### Moving to another PC

1. **On the new PC**, install Docker Desktop (start it once), Node.js (LTS)
   and Git. Go is not needed: the API compiles inside Docker.
2. Get the code:

   ```
   git clone https://github.com/bahaaAbd3911/StockWiseProjectRipo2.git
   ```

3. **On the old PC**, double-click `Backup StockWise.cmd`. Carry the zip
   over on a USB stick or through a private cloud folder, never by email or
   chat.
4. **On the new PC**, double-click `Setup StockWise.cmd` and choose the zip.

Afterwards, keep in mind:

- **The two PCs don't share data.** Git moves code only. Treat one PC as
  the real one, or make a new backup each time you switch.
- **Before working, `git pull`; afterwards, commit and push.** On a new PC,
  set `git config user.name` and `user.email` once.
- **Ports 5173, 8080 and 5433 must be free.**

The commands you'll use day to day:

| Need | Command (in `backend`) |
|---|---|
| after changing Go code | `docker compose -f docker-compose.dev.yml restart api` (it recompiles; seconds after the first time) |
| the API's log, including printed emails | `docker compose -f docker-compose.dev.yml logs -f api` |
| stop everything (data is kept) | `docker compose -f docker-compose.dev.yml stop` |

How the setup works:

- **Settings.** The API container reads `backend/.env` like `go run`
  does, except `DATABASE_URL`, which the compose file points at the database
  inside Docker. The `DATABASE_URL` in `.env` (port 5433) is for Windows
  tools: the migration tool, the tests, a database client.
- **Images.** Uploaded images stay in `backend/data/uploads`, shared with
  the container.
- **Docker Desktop must be running.** After a reboot, start it, and the
  database and API come back by themselves.
- **Running the API on Windows instead** (`go run ./cmd/api`) still works:
  stop the container first (`... stop api`), because both use port 8080.

About the database:

- It listens only on this computer, on port **5433**. Port 5432 is left
  free for a PostgreSQL installed on Windows.
- The data lives in the Docker volume `stockwise-dev_pgdata`. `stop` and
  `up` keep it; deleting the volume deletes it.
- Backup:

  ```
  docker exec stockwise-dev-db-1 pg_dump -U postgres --format=custom ecommerce > dev.dump
  ```

- The data from the earlier Windows PostgreSQL (port 5432) was copied into
  it on 2026-11-28. Every table's row count matched, and so did the
  isolation policies and permissions. The old database was left untouched,
  and its setting is kept as a comment in `.env`.

**If the site is slow on Windows:** measure where the time goes before
blaming the database. On this project's PC (2026-11-28):

- inside Docker's network, queries took under 1 ms;
- from Windows programs to `localhost`, 42% of them stalled for up to
  3 seconds, whichever database was used.

The cause is on the Windows side. The usual suspects are a loopback
capture driver (the **Npcap Loopback Adapter**, installed with
Wireshark/Nmap) and antivirus scanning of database files and local
traffic. Disable or uninstall them (administrator rights needed) and
measure again.

## One shop

```powershell
cd backend
copy .env.example .env        # set DATABASE_URL, and a random JWT_SECRET of 32+ characters
go run ./cmd/migrate up       # create / update the database
go run ./cmd/api              # the API on http://localhost:8080

# in a second terminal
cd Front-End
npm install
npm run dev                   # the shop on http://localhost:5173
```

From the project root, `npm run api` and `npm run dev` do the same.

- `localhost` is the `main` store.
- **Emails are printed in the API's terminal** (`MAIL_DRIVER=log`). Copy
  confirmation and reset links from there.
- **The first store admin:** register on the shop, then in PostgreSQL run
  `UPDATE users SET role = 'admin' WHERE store_id = 1 AND email = 'you@example.com';`,
  then log in again.

## Several stores and the platform console

1. Add `PLATFORM_DOMAIN=localhost` to `backend/.env` and restart the API.
2. Create a platform admin (it prints a password):

   ```powershell
   go run ./cmd/platform create-admin -email you@example.com
   ```

3. Open `http://admin.localhost:5173`, sign in, and create a store `ahmad`.
4. The invite link is printed in the API terminal. Open it to set the store
   admin's password.
5. Open `http://ahmad.localhost:5173`.

Browsers send every `*.localhost` name to your own computer, and the Vite
proxy keeps the name, so the backend sees which store was opened.

## When something does not work

| Symptom | Likely cause |
|---|---|
| API exits at start with a list of settings | fix what it lists; production mode is strict on purpose |
| "relation ... does not exist" | run `go run ./cmd/migrate up` |
| every page says "store not found" | `PLATFORM_DOMAIN` is set but you opened `localhost`; open `<slug>.localhost:5173`, or set `DEFAULT_STORE=main` |
| checkout says "please confirm your email" | open the confirmation link printed in the API terminal |
| 429 while testing | the rate limits; wait for `Retry-After`, or set `RATE_LIMIT_ENABLED=false` locally (never in production) |
