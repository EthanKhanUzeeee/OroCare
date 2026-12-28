# OroCare Staff Desk

The staff side of OroCare. The website opens straight to the staff sign-in. There is no patient page.

> **Beta with sample data.** Statuses and doctor names are made up.

## Run it

You need Node.js 22 or newer. Open PowerShell in this folder.

First time only:

```powershell
npm run setup
```

Every time:

```powershell
npm run dev
```

Open http://localhost:5189. Press `Ctrl+C` to stop. Your data is kept in `backend/.data`.

Sign in with a pretend account from `backend/src/beta-accounts.js`. Never use those on a real site.

## Test it

```powershell
npm test
```

## Folders

| Folder | What is inside |
| --- | --- |
| `orocare-frontend/` | The Staff Desk website |
| `backend/` | The API, the database starter and the sample data |
| `sql/` | The database tables and security rules |

## Good to know

- It uses its own ports (5189, 8788, 54330), so it can run next to the full OroCare.
- On your computer it has its own database, so changes here do not show on the full OroCare.
- `GET /api/status` still gives the public statuses without a sign-in. The staff website does not use it. It is there so a patient website can read what staff save.

## Put it online

`render.yaml` sets it up on Render as `orocare-staff`. Render asks for `DATABASE_URL`: use Neon's direct address, with connection pooling off.

- The same database as the full OroCare: staff changes show on the patient website. Give both sites the same `DEMO_STAFF_PASSWORD`.
- A new database: the two stay separate.
