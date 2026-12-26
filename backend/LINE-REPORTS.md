# Patient line reports: backend and database instructions

> **Removed.** This feature was taken off the website on 25 Dec 2026. Do not build it. This page is kept for reference only.

For the backend/database team. The website side follows this document, so please keep the names and values exactly as written.

## What it is for

Patients tap "Still there" or "Not there" to say if the line at a facility matches what staff posted. The backend stores each report, limits repeats, and returns only totals.

**A report must never change the staff status, its expiry time, the sorting or the suggestions.** Reports live in their own table and nothing else reads them.

## What to build

1. One private table for reports.
2. Three functions, each called with `POST` and a JSON body:
   - `submit_line_report`
   - `get_line_totals`
   - `get_staff_line_counts`

Supabase is the suggested choice, because its database functions already work this way. Any other server is fine if it answers the same way.

## Settings

| Setting | Value |
|---|---|
| Different devices needed before the public sees a line | 2 |
| Those devices must agree within | 30 minutes |
| Reports are hidden after | 2 hours |
| One report per device, facility and service every | 1 hour |

The website keeps its copy in `orocare-frontend/src/js/report-settings.js`. If you change a number, change both.

## Table: `line_reports`

| Column | Type | Notes |
|---|---|---|
| `id` | big integer, auto | |
| `device_hash` | text, required | SHA-256 of the device code. Never store the code itself |
| `facility` | text, required | From the allowed list |
| `service` | text, required | From the allowed list |
| `shown_level` | text, can be empty | The staff level the patient saw. Empty if there was none |
| `level` | text, required | The level the patient reported |
| `created_at` | timestamp with time zone, required | Set by the server, never sent by the website |

Do not add columns for name, location, internet (IP) address, symptoms or any health detail.

Suggested index: `(facility, service, created_at)`.

### Allowed values

- **facility:** `jrbgh`, `nmmc`, `cdo-cho`, `carmen-bhc`, `madonna`, `st-francis`, `ace`, `cumc`, `maria-reyna`
- **service:** `consultation`, `prenatal`, `vaccination`, `dental`, `refill`, `lab`, `medcert`
- **level** and **shown_level:** `Available`, `Busy`, `Very busy`

There is no emergency service on purpose. Reject it.

## 1. `submit_line_report`

Request:

```json
{
  "p_device": "5f0c6c1e9a7b4d2f8e3a1b6c7d9e0f12",
  "p_facility": "jrbgh",
  "p_service": "prenatal",
  "p_shown_level": "Busy",
  "p_level": "Busy"
}
```

- `p_device` is a random code made by the browser: exactly 32 characters, `0-9` and `a-f`.
- `p_shown_level` is `null` when staff had no current level.
- "Still there" means `p_level` equals `p_shown_level`. "Not there" means they differ.

Steps:

1. Check every value against the lists above. If anything is wrong, return HTTP 400 and save nothing.
2. If this device already reported this facility and service less than 1 hour ago, save nothing and answer `too_soon`.
3. Otherwise save the report and answer `saved`.

Answer, HTTP 200:

```json
{ "status": "saved" }
```

or

```json
{ "status": "too_soon" }
```

- Send `saved` only after the row is really stored. The website thanks the patient only when it reads `saved`.
- Two requests sent at the same moment must not both be saved. In Postgres, take a `pg_advisory_xact_lock` on device + facility + service before checking.

## 2. `get_line_totals` (public)

Request: `{}`

Answer, HTTP 200. An empty list is fine:

```json
[
  { "facility": "jrbgh", "service": "prenatal", "level": "Busy", "patients": 2, "seconds_ago": 480 }
]
```

For each facility and service:

1. Use only reports from the last 2 hours.
2. Keep only the newest report from each device.
3. Group them by `level`. For each report in a group, count the different devices in the 30 minutes up to and including that report.
4. Find the newest report whose count is 2 or more. Return that count as `patients` and that report's age as `seconds_ago`.
5. If no report in the group reaches 2, **leave the group out**. Do not return a count of 1, because that would reveal one person's report.

If two levels both qualify, return both. The website chooses which one to show.

## 3. `get_staff_line_counts` (staff)

Request: `{}`

Answer, HTTP 200:

```json
[
  { "facility": "jrbgh", "service": "prenatal", "still_count": 3, "not_count": 1 }
]
```

- Use the last 2 hours and only the newest report from each device.
- `still_count`: `level` equals `shown_level`. `not_count`: they differ.
- Leave out reports where `shown_level` is empty.
- Counts of 1 are allowed here.

**Staff Desk has no login yet**, so for now anyone who opens it can see these counts. That is acceptable for a demo only. Before real use, add staff login and allow this function for signed-in staff only.

## Security

- Turn on Row Level Security for `line_reports` and add **no** policies. Also remove table access from the public roles. Visitors must reach the data only through the functions.
- In Supabase: make the functions `security definer` with an empty `search_path`, remove the default "everyone can run" permission, then allow only the roles that need each function.
- Never give the website the service role or secret key. It gets only the public (publishable) key.
- Do not save or log device codes or IP addresses with the reports.
- Delete reports older than 2 hours, for example at the start of each `submit_line_report`.
- Know the limit: clearing the browser gives a person a new device code, so someone determined could fake two devices. Add general request limits at the server or gateway if you can.

## Connecting the website

Send the frontend team two values. They go in `orocare-frontend/.env.local`:

```
VITE_REPORTS_API_URL=https://YOUR-PROJECT.supabase.co/rest/v1/rpc
VITE_REPORTS_API_KEY=your-public-key
```

- The website calls `VITE_REPORTS_API_URL` + `/submit_line_report`, and so on.
- It sends `Content-Type: application/json`, plus the key in an `apikey` header if a key is set.
- Allow requests (CORS) from the website's address, including those two headers.
- Until this is connected, the website says "Not sent. Try again." and shows no totals.

Write the table and functions as a migration file in the `sql/` folder, and test it on a test project before the real one.

## Done when

- [ ] One device reports: `get_line_totals` returns nothing for it.
- [ ] A second device reports the same level within 30 minutes: the total appears with `patients: 2`.
- [ ] Two devices report the same level 31 or more minutes apart: nothing appears.
- [ ] Two devices report different levels: nothing appears.
- [ ] The same device reports the same facility and service again within the hour: `too_soon`, and no new row.
- [ ] The same device reports a different service: `saved`.
- [ ] Two identical requests at the same moment: only one row.
- [ ] After 2 hours, both read functions return nothing for that report.
- [ ] A wrong facility, service, level or device code returns HTTP 400 and saves nothing.
- [ ] Reading or writing the table directly with the public key is refused.
- [ ] The staff status is identical before and after reports.
