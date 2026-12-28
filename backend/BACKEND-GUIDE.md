# OroCare backend guide

For the backend/database team. This covers the whole website.

> **Update, 25 Dec 2026: a local beta now does what this guide asks.** It has a real Postgres database, staff login and shared statuses, and it runs on your own computer. To run it, see [README.md](README.md). On 28 Dec 2026: a demo of it can also go online with Render and Neon, still with sample data. See [../DEPLOY.md](../DEPLOY.md). The guide below is still the plan for going live. Where it differs from the beta, use the table here.

### Where the beta differs from this guide

| This guide says | The beta does |
|---|---|
| Supabase, with functions called by `POST` | A small Node.js API (`src/`) and its own Postgres |
| `get_facility_status` | `GET /api/status` |
| `save_service_status` | `PUT /api/desk/service` |
| `save_facility_details` | `PUT /api/desk/details` |
| `list_staff`, `invite_staff`, `remove_staff` | `GET`, `POST` and `PATCH /api/staff` |
| Names such as `p_facility` and `updated_at` | Names such as `facility`, `todayAt` and `crowdAt` |
| A crowd level and cutoff per service | The same, plus today's state first: confirmed, not confirmed yet, or not available today |
| Staff choose the crowd level | Staff can also type how many people are waiting, and the website suggests the level. Patients never see the number |
| One `updated_at` per service, and old rows are not hidden | Separate times for today's state and the crowd level. A crowd level becomes `Unknown` after 2 hours. Today's state, the doctor status and the note count only on the day they were saved |
| If two staff save at once, the last one wins | The second save is refused (409) and shows the newer values |
| Do not write your own password storage | The beta stores passwords itself, as scrypt hashes, because there is no login service on your computer |
| Staff are invited by email and set their own password | The manager types a temporary password and shares it privately. No email is sent, and a forgotten password cannot be reset yet |
| Removing a staff member | The manager turns their access off, and can turn it on again. The change history keeps their name |
| One doctor status per facility | Also the doctors of each service: in, on a break or out today, with a short note. Patients see their names. There is no screen to add or rename doctors yet |
| No reason for a service that is not available | Staff can give a reason, and patients can read it |
| Not in this guide | A change history, crowd ranges per facility, sample data marks, and the Shift handoff with Gemini |

### What is left before going live

- [ ] Backups for the hosted Postgres database (Neon). Only the project owner's login may change its tables.
- [ ] The real version online. Render has only the demo, with sample data.
- [ ] Real accounts in place of the beta ones, and password reset by email. Decide if a ready-made login service should do this.
- [ ] A legal and privacy review. The privacy notice on the website is a draft.
- [ ] A nurse to review the phrase list, above all the emergency phrases, and native speakers to review the wording.
- [ ] Real doctor names in place of the placeholders, with each facility's agreement, and a screen for managers to add and rename them.
- [ ] Each facility to confirm its own crowd ranges, services and cutoffs. Its own ranges go in `facility_crowd_ranges`.
- [ ] `DEMO_CLOCK` set to `false` in `orocare-frontend/src/js/clock.js`, and `OROCARE_DEMO_CLOCK` not set on the server.
- [ ] A test with the real Gemini. So far only a pretend one was used.

## What OroCare does

OroCare helps people in Cagayan de Oro check a clinic or hospital before they travel. It shows how busy it is, whether a doctor is in, the walk-in cutoff and how to book.

- **Patients** never log in.
- **Staff** update their facility's status on the Staff Desk.

## How it works today

The website is plain JavaScript with Vite (not React). It reads statuses from the beta API and shows no made-up status of its own.

| Problem now | Why it matters |
|---|---|
| The online version is only a demo | A free Render site sleeps after 15 minutes without visitors |
| Most statuses are sample data | Nobody can use them to choose a facility |
| The accounts are pretend ones, and only two facilities have them | Real staff cannot sign in yet |

## What to build, in this order

| Step | Part | Website side |
|---|---|---|
| 1 | Shared status, set per service | Connected in the beta |
| 2 | Staff login | Connected in the beta |

- **Never let the public write to the status tables.**
- Suggested tool for the online version: Supabase, because it includes a Postgres database, login and functions the website can call.

**What stays in the website:** names, addresses, phone numbers, booking links, services and photos stay in `orocare-frontend/src/data/facilities.js`. They rarely change. The backend stores only what changes during the day.

## Facility codes

Use these exact codes everywhere:

| Code | Facility |
|---|---|
| `jrbgh` | J.R. Borja General Hospital |
| `nmmc` | Northern Mindanao Medical Center |
| `cdo-cho` | Cagayan de Oro City Health Office |
| `carmen-bhc` | Carmen Barangay Health Center |
| `madonna` | Madonna and Child Hospital |
| `st-francis` | Saint Francis Doctors' Hospital and Medical Center |
| `ace` | ACE Medical Center CDO |
| `cumc` | Capitol University Medical Center |
| `maria-reyna` | Maria Reyna - Xavier University Hospital |

## What the team already has

Checked on 2026-12-23 by reading the code in the team repo. Nobody logged in to Supabase or Vercel for this check, so the live setup is **not confirmed**.

### `Mediqueue-V2` branch: a demo backend

Vercel functions (`api/`, `cloud/`) that save to Supabase. Its own 30 tests pass, but they use a pretend database.

It was built for the old MediQueue app and **does not match OroCare as it is**:

| V2 now | OroCare needs |
|---|---|
| Everything sits in one JSON row, `mediqueue_demo_state` | The separate tables in this guide |
| One shared staff code, and the user picks any facility | A personal login tied to a facility |
| All data resets every day, and the city dashboard can reset it | Data that stays until staff change it |
| A demo clock that starts at 10:10 AM | Real times |
| Six facilities, two of which are not in OroCare | The nine facilities above |

**Good parts to reuse**

- `cloud/store.mjs`: keeps the Supabase secret key on the server.
- `cloud/handler.mjs`: checks the request's origin, size and format, limits login attempts and hides error details.
- The database rule that blocks public access to the table (`supabase/mediqueue-demo.sql`).
- `tests/cloud-api.test.mjs`: a good pattern for testing without a real database.
- `VERCEL-SETUP.md`: how to set the secret values in Vercel. OroCare does not use `MQ_STAFF_SECRET`, `MQ_CITY_SECRET` or `MQ_BOARD_ID`.

**Do not reuse** the single JSON row, the shared codes, the daily reset, the demo clock or the patient feedback. The city dashboard is not part of OroCare. The Gemini handoff is already built into the beta API (`src/handoff.js`), so you do not need to build it. It checks the staff login. The shared staff code is gone.

### `main` branch: signs of a closer database

The old app on `main` calls a Supabase database that is nearer to this guide:

- `public_facility_services` and `facility_services`: status per facility and service
- `staff_profiles`: links a signed-in user to a facility
- `update_service_status`: a function that saves one service
- Email and password login through Supabase Auth

**The SQL for it is not in the repo.** Find out who owns that Supabase project and whether it still exists. If it does, export its table design into `sql/` and compare it with this guide before building anything new.

### Recommended path

This was written before the beta. The beta's tables are in `sql/`, so start from those files, not from an empty database.

1. Use the team's existing Supabase project if you can get into it. Add the new tables beside the old ones. Do not delete or rename old tables while an old app still uses them.
2. Build the tables and functions in this guide inside Supabase, with Supabase Auth for login.
3. Use a Vercel function only where a secret key is needed, such as `invite_staff`. The V2 code is a good starting point for that.

If you would rather run every function on Vercel, that also works, as long as the names and answers stay the same. V2's origin check refuses requests from any other address, so a separate address needs a list of allowed websites.

### Matching old codes to OroCare codes

Use this only if real data must be moved. **V2's patient feedback is sample data, so do not copy it.**

| V2 facility | OroCare |
|---|---|
| `carmen` | `carmen-bhc` |
| `borja` | `jrbgh` |
| `nmmc` | `nmmc` |
| `reyna` | `maria-reyna` |
| `lapasan`, `kauswagan` | Not in OroCare |
| None | `cdo-cho`, `madonna`, `st-francis`, `ace`, `cumc` |

| V2 service | `main` code | OroCare |
|---|---|---|
| `general` | `GEN_CONSULT` | `consultation` |
| `prenatal` | `PRENATAL` | `prenatal` |
| `vaccine` | `CHILD_VAX` | `vaccination` |
| `dental` | `DENTAL` | `dental` |
| `refill` | `MED_REFILL` | `refill` |
| `lab` | `LAB_TESTS` | `lab` |
| `certificate` | `MED_CERT` | `medcert` |
| `peds` | None | Not in OroCare |

| V2 crowd | OroCare |
|---|---|
| `0` | `Not Busy` |
| `1` | `Busy` |
| `2` | `Very Busy` |
| empty | `Unknown` |

- V2 stores a cutoff as milliseconds after midnight. OroCare uses text such as `4:00 PM`.
- V2 staff can mark a service **unavailable today**. In OroCare this is today's state, `unavailable`. Do not turn it into a crowd level.
- Some phone numbers in V2 differ from the website's. Do not copy them. Call the facility to confirm first.

## Step 1: shared status

**Crowd level and cutoff are set per service.** For example, Prenatal Care can be Busy while Dental is Not Busy. Doctor status and the advisory note stay per facility.

### Services at each facility

| Facility | Services |
|---|---|
| `jrbgh` | `consultation`, `prenatal`, `dental`, `refill`, `lab`, `medcert` |
| `nmmc` | `consultation`, `prenatal`, `dental`, `refill`, `lab`, `medcert` |
| `cdo-cho` | `consultation`, `prenatal`, `vaccination`, `dental` |
| `carmen-bhc` | `consultation`, `prenatal`, `vaccination`, `dental` |
| `madonna` | `consultation`, `prenatal`, `lab` |
| `st-francis` | `consultation`, `vaccination`, `refill`, `lab` |
| `ace` | `consultation`, `prenatal`, `dental`, `refill`, `lab` |
| `cumc` | `consultation`, `prenatal`, `dental`, `refill`, `lab` |
| `maria-reyna` | `consultation`, `prenatal`, `refill`, `lab` |

That is 41 facility and service pairs. If this list changes, the website and the database must change together.

There is no emergency service on purpose. Emergency care never has a crowd level or cutoff here.

### Table: `service_status`

One row per facility and service, so 41 rows. The beta's table has more columns. See `sql/001_tables.sql`.

| Column | Type | Rules |
|---|---|---|
| `facility` | text | One of the facility codes |
| `service` | text | One of the services listed for that facility |
| `crowd` | text, required | `Not Busy`, `Busy`, `Very Busy` or `Unknown` |
| `cutoff` | text | A time written like `4:00 PM`. Empty means the facility has not given one |
| `updated_at` | timestamp with time zone | Set by the server. Empty until staff first update it |
| `updated_by` | staff user id | Set by the server. Never shown to the public |

Use `facility` and `service` together as the primary key.

### Table: `facility_details`

One row per facility.

| Column | Type | Rules |
|---|---|---|
| `facility` | text, primary key | One of the facility codes |
| `doctor_in` | true/false | Empty until staff first update it |
| `note` | text, required | Can be blank. Suggested limit: 200 characters. Plain text only |
| `updated_at` | timestamp with time zone | Set by the server. Empty until staff first update it |
| `updated_by` | staff user id | Set by the server. Never shown to the public |

Start every service with `crowd` = `Unknown` and an empty cutoff. **Do not copy the crowd, doctor or cutoff values from the website or `src/sample-data.js` as real data.** They were made up for the demo. Ask each facility for the real cutoff of each service.

### `get_facility_status` (public)

`POST` with `{}`. Returns every facility with all its services:

```json
[
  {
    "facility": "madonna",
    "doctor_in": true,
    "note": "",
    "updated_at": "2026-12-23T02:10:00Z",
    "services": [
      { "service": "consultation", "crowd": "Not Busy", "cutoff": "6:00 PM", "updated_at": "2026-12-23T02:10:00Z" },
      { "service": "prenatal", "crowd": "Busy", "cutoff": "4:00 PM", "updated_at": "2026-12-23T01:45:00Z" },
      { "service": "lab", "crowd": "Unknown", "cutoff": null, "updated_at": null }
    ]
  }
]
```

- Never return `updated_by`.
- Return each `updated_at` as it is. The website works out "12 minutes ago" from it. Do not reset or hide old rows on the server.

### `save_service_status` (signed-in staff only)

Saves one service:

```json
{ "p_facility": "jrbgh", "p_service": "prenatal", "p_crowd": "Busy", "p_cutoff": "2:00 PM" }
```

**Saving one service must not change any other service or its `updated_at`.** Otherwise an old crowd level would look freshly checked.

Saving the same values again is allowed and must still refresh that service's `updated_at`. That is how staff confirm "still correct".

### `save_facility_details` (signed-in staff only)

Saves the doctor status and note:

```json
{ "p_facility": "jrbgh", "p_doctor_in": true, "p_note": "" }
```

This must not change any service's `updated_at`.

### Rules for both save functions

1. No valid login: return HTTP 401.
2. Staff member not assigned to that facility: return HTTP 403.
3. Any value breaks the rules above, or the facility does not offer that service: return HTTP 400 and save nothing.
4. Otherwise save it, set `updated_at` and `updated_by` on the server, and return the saved row without `updated_by`.

If two staff save the same service at nearly the same time, the last one wins. That is fine for now.

## Step 2: staff login

**Each facility has one person who manages its staff accounts**, called the facility manager here.

| Who | Can do |
|---|---|
| Project owner | Create, replace or remove each facility's manager |
| Facility manager | Add and remove staff at their own facility only, and update its status |
| Staff | Update the status of their own facility only |
| Patients | No login. Read the public status |

- Use Supabase Auth or a similar ready-made login. Do not write your own password storage.
- **No public sign-up.** Managers invite staff by email, and each person sets their own password.
- The project owner sets up the first manager for each facility directly in the Supabase dashboard. The website does not need a screen for that.
- Provide password reset and sign-out.

### Table: `staff_members`

| Column | Type | Rules |
|---|---|---|
| `user_id` | user id | From the login system |
| `facility` | text | One of the facility codes |
| `role` | text, required | `manager` or `staff` |
| `added_by` | user id | Set by the server. Empty for managers set up by the project owner |
| `created_at` | timestamp with time zone | Set by the server |

- Use `user_id` and `facility` together as the primary key, so one person can work at two facilities.
- Allow only one `manager` per facility. In Postgres, use a unique index on `facility` where `role = 'manager'`.
- Check this table on the server for every save. Do not trust a role or facility sent by the website.

### Functions for managers

| Function | Request | What it does |
|---|---|---|
| `list_staff` | `{ "p_facility": "jrbgh" }` | Returns that facility's staff: user id, email, role and date added |
| `invite_staff` | `{ "p_facility": "jrbgh", "p_email": "person@example.com" }` | Sends an invite and adds them with the role `staff` |
| `remove_staff` | `{ "p_facility": "jrbgh", "p_user_id": "..." }` | Removes them from that facility |

- Not signed in: HTTP 401. Not the manager of that facility: HTTP 403. Bad values: HTTP 400.
- Managers cannot create another manager, change roles or remove themselves. Only the project owner can.
- Removing someone must stop their access to that facility straight away. If they also work at another facility, that access stays.
- If the email already has an account, add the facility to it. Do not create a second account.
- `invite_staff` needs the secret key to send invites, so it must run on the server, for example as a Vercel function based on the V2 code, or a Supabase Edge Function. Never put that key in the website. Its address differs from the database functions, so include it when you hand over.

## Security rules

- Turn on Row Level Security for every table. The public reaches data only through the functions.
- Never put the secret or service role key in the website, a chat or the project files. The website gets only the **public** key.
- Do not collect patient names, symptoms, location or any health detail.
- Check every value on the server, even if the website already checked it.
- Turn on backups before real facilities use it.

## Files and handover

- Put database changes in the `sql/` folder as numbered migration files. The next one starts with `007_`. Do not edit the files that are already there.
- Test on a test project first, not the real one.
- Send the frontend team the server address, the public key and two test accounts for one facility: a manager and a staff member. Share the test passwords privately, not in a file.
- If you need to change a name or value in steps 1 or 2, tell the frontend team before they connect it.

## Questions for the team

1. Who owns the Supabase project that `main` uses, and does it still exist?
2. Is V2 live on Vercel now, and does anyone still use it?
3. Answered: staff can now mark a service "Not available today". It is in the beta.

## Done when

The tests in `test/` check most of these on the beta (`npm test`). Check each one again on the online version.

- [ ] Staff save an update, and a different phone shows it after a refresh.
- [ ] `updated_at` is the real time of the save.
- [ ] Saving Prenatal Care leaves the other services and their times unchanged.
- [ ] A service the facility does not offer is refused (400).
- [ ] Someone not signed in cannot save (401).
- [ ] Staff from one facility cannot change another (403).
- [ ] A wrong crowd level, cutoff or facility code is refused (400) and saves nothing.
- [ ] Removing a staff member stops their access straight away.
- [ ] A manager can invite and remove staff at their own facility, but not at another one (403).
- [ ] Ordinary staff cannot invite or remove anyone (403).
- [ ] A facility cannot have two managers.
- [ ] The public key cannot read or write any table directly.
- [ ] Public answers never include staff names, emails or ids.
