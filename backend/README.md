# backend

The API and the local beta. The API is the part between the website and the database. It is plain Node.js with a real Postgres database.

`npm run beta` runs it on your own computer. To put a demo online, see [../DEPLOY.md](../DEPLOY.md).

| File | What it covers |
| --- | --- |
| [BACKEND-GUIDE.md](BACKEND-GUIDE.md) | The full plan, how the built version differs, and what is left before going live |
| [LINE-REPORTS.md](LINE-REPORTS.md) | An old feature that was removed. For reference only |
| [../sql/README.md](../sql/README.md) | The database tables and security rules |

## Run it

Run `npm install` once in `orocare-frontend` and once here. Then, in this folder:

```powershell
npm run beta
```

| Part | Address |
| --- | --- |
| Website | http://localhost:5188 |
| API | http://127.0.0.1:8787 |
| Database | port 54329, this computer only |

- You do not need to install Postgres. The `embedded-postgres` package brings it.
- Press `Ctrl+C` to stop all three. Use it instead of closing the window.
- "Port is already in use" means the beta is already running in another window. Close that one first.
- The Staff Desk opens without a password: choose any facility. Only `npm run beta` allows this. `npm start` and `npm run api` always ask for an account.
- Beta logins are in `src/beta-accounts.js`: a manager and a staff member for JRBGH and for Carmen.

## Your data

- The database is saved in `backend/.data`. Git ignores this folder. Do not share it.
- If the database does not start, look in `backend/.data/postgres.log`.
- Do not delete `backend/.data/secrets.json`. The saved database cannot be opened without it.
- Sample rows are marked and get fresh times on each start. Rows that staff saved stay.

Give the sample rows fresh times now. This also works while the beta is running:

```powershell
npm run reset-samples
```

Turn every status back into sample data, including what staff saved. Accounts and the change history stay:

```powershell
npm run reset-samples -- --all
```

## Test it

The tests use their own temporary database, not your beta data.

```powershell
npm test
```

## What the API answers

| Address | Who | What it does |
| --- | --- | --- |
| `GET /api/health` | Everyone | Says if the database answers |
| `GET /api/status` | Everyone | The status of all nine facilities |
| `POST /api/login`, `POST /api/logout`, `GET /api/me` | Everyone | Sign in, sign out, who am I |
| `POST /api/open-desk` | `npm run beta` only | Opens the Staff Desk without a password |
| `POST /api/password` | Signed in | Change your own password |
| `GET /api/desk` | That facility's staff | Everything on the Staff Desk |
| `PUT /api/desk/service` | That facility's staff | Save one service |
| `POST /api/desk/confirm-all` | That facility's staff | Confirm the services nobody decided on yet today |
| `PUT /api/desk/details` | That facility's staff | Save the doctor status and advisory |
| `GET`, `POST`, `PATCH /api/staff` | That facility's manager | List, add, or turn staff access on and off |
| `GET /api/handoff` | Signed in | Says if Gemini is set up |
| `POST /api/handoff` | That facility's staff | Ask Gemini for an order |

## How security works

- Passwords are stored only as slow, salted hashes (scrypt), so nobody can read them.
- Signing in gives the browser a cookie that page code cannot read. It ends after 12 hours. The database keeps only a hash of it.
- After 8 wrong tries in 15 minutes, an account must wait.
- The API checks every value, and checks for each request that the person still works at that facility. Turning off access works at once.
- The database checks the facility again by itself. See [../sql/README.md](../sql/README.md).
- Changes sent from another website are refused.
- If two people edit the same row, the second save is refused and shows the newer values.
- Patients never see staff names, emails or the number of people waiting.

## Settings

Set these in PowerShell before you start, for example `$env:GEMINI_API_KEY = "your-key"`. They last until you close the window. The backend does not read any settings file.

| Name | What it does |
| --- | --- |
| `GEMINI_API_KEY` | Turns on Gemini in the Shift handoff. Not tested with the real Gemini yet |
| `OROCARE_DEMO_CLOCK` | The beta uses `1`: cutoffs in the handoff start at 10:10 AM, like the website. `0` uses the real time. Change `DEMO_CLOCK` on the website too |

`npm start` is what the hosting service runs: the website and the API together. See [../DEPLOY.md](../DEPLOY.md).

`npm run api` starts only the API, against a database that is already prepared. It also needs `DATABASE_URL`, and can use `PORT`, `HOST` and `ALLOWED_ORIGINS`. See `src/api.js`.
