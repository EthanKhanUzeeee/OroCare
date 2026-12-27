# Put OroCare online

This puts the demo online for free: the website and the API on Render, and the database on Neon.

> **Demo only.** The site shows made-up statuses, and the banner says so. The list "Not ready for real use" in [README.md](README.md) still applies.

## 1. The database (Neon)

The Neon project is already linked to this folder. `neon.ts` describes it, and `neon deploy` saves its address in `.env.local`.

1. Open the project at https://console.neon.tech.
2. Press **Connect** and turn **Connection pooling** off.
3. Copy the address. It starts with `postgresql://`. It is a secret: do not put it in a file, a chat or GitHub.

A free Render database also works, but Render allows only one and it stops after 30 days.

## 2. Put the site online (Render)

The first time, Render asks to read your GitHub repositories. Allow this one.

1. Sign in at https://dashboard.render.com and choose **New**, then **Blueprint**.
2. Pick this repository, then the branch you want online.
3. Render reads `render.yaml` and asks for `DATABASE_URL`. Paste the address from step 1.
4. Press **Apply** and wait until the service says **Live**. Open its address.

To check it, open the address with `/api/health` at the end. It should show `{"ok":true}`.

The branches use different service names, so both can be online together. They can share one database, but then a change on one Staff Desk shows on both sites. For separate data, make a second Neon project.

## Sign in to the Staff Desk

- **Emails:** in `backend/src/beta-accounts.js`.
- **Password:** not the one in that file. Render makes a private one. In Render, open the service, then **Environment**, then `DEMO_STAFF_PASSWORD`.
- Each start sets the pretend accounts to that password. If two sites share a database, give both the same one.

## Good to know

- A free Render site sleeps after 15 minutes without visitors. The next visit can take about a minute, so open it shortly before a demo.
- Sample statuses get fresh times every 15 minutes and at each start. What staff saved stays.
- A push to the branch puts the new version online by itself.

To turn everything staff saved online back into sample data, open PowerShell in `backend`:

```powershell
npm run reset-samples -- --all --online
```

## Try it on your computer with the Neon database

This uses the real online database, not the one from `npm run beta`. In the project folder:

```powershell
npm run build
```

```powershell
$env:OROCARE_DEMO = "1"
```

```powershell
npm start
```

Open http://localhost:10000. To sign in to the Staff Desk there, set `$env:DEMO_STAFF_PASSWORD` to a password of 12 characters or more before you start.

## Settings

| Name | What it does |
| --- | --- |
| `DATABASE_URL_UNPOOLED` or `DATABASE_URL` | The database owner's direct address. The first one wins. `neon deploy` saves both in `.env.local`. Used only to prepare the database. Requests use the limited `orocare_app` user, which the server makes itself |
| `OROCARE_DEMO` | `1` adds sample statuses and starts the cutoff clock at 10:10 AM. For real use, remove it and set `DEMO_CLOCK` to `false` in `orocare-frontend/src/js/clock.js` |
| `DEMO_STAFF_PASSWORD` | Adds the pretend staff accounts with this password, 12 characters or more. Without it there are no accounts |
| `GEMINI_API_KEY` | Optional. Turns on Gemini in the Shift handoff |

## If it does not start

Open **Logs** in Render. The last line says what is wrong, for example a missing `DATABASE_URL` or a pooled address.