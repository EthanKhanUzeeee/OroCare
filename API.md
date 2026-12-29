# Backend handoff

For the backend/database lead. The hosting, database and language are your choice. The website only needs the addresses below to answer as described.

## Start here

1. **Patient page:** build `GET /api/status`. This alone makes live statuses show.
2. **Staff Desk:** build sign-in (`/api/me`, `/api/login`, `/api/logout`, `/api/password`), then `/api/desk` and its two saves.
3. **Managers:** build `/api/staff`. Add the first manager of each facility yourself, because the website has no sign-up page.
4. **Optional:** `/api/handoff` (Gemini). To leave it out, answer `GET` with `{ "ready": false }`.

Look into these, or the website will not work properly:

- **Same address:** the website and `/api` must share one address, or your host must forward `/api`. On two addresses, status and sign-in fail.
- **Website build:** run `npm ci`, then `npm run build` in `orocare-frontend`. Host the `dist` folder it makes. Use HTTPS, because phones share a location only on a secure page.
- **Database:** `sql/` is written for Postgres. With another kind of database, use it as a reference for the tables, starting data and access rules.
- **Philippine time:** "today" must follow it, whatever time zone the server uses.
- **Demo settings:** before real use, set `DEMO_CLOCK` to `false` in `orocare-frontend/src/js/clock.js`. Until then, cutoffs are checked as if the page opened at 10:10 AM.

The rest of this page is the detail to look up while building.

This was written from the earlier Node.js backend, which is no longer in this folder. The full code is still in the Git history: `git show a15ca18:backend/src/server.js`.

## Basics

- The website calls `/api/...` on **its own address**. Serve both from one address, or forward `/api` to the backend. While developing, `orocare-frontend/vite.config.js` forwards `/api` to `http://127.0.0.1:8787`.
- Requests and answers are JSON. Times are ISO text in UTC. Cutoffs are text like `"4:00 PM"`, or `null`.
- Errors answer with the right status code and `{ "error": "A short message for the person" }`. The website shows that message.
- Sign-in uses a cookie: `HttpOnly`, `SameSite=Strict`, `Secure` when online. It lasted 12 hours.
- Refuse changes sent from another website (check the `Origin` header).
- Limit wrong passwords. Before, an account had to wait after 8 wrong tries in 15 minutes.

## Fixed values

| Name | Values |
| --- | --- |
| facility | `jrbgh`, `nmmc`, `cdo-cho`, `carmen-bhc`, `madonna`, `st-francis`, `ace`, `cumc`, `maria-reyna` |
| service | `consultation`, `prenatal`, `vaccination`, `dental`, `refill`, `lab`, `medcert` |
| today | `confirmed`, `scheduled` (nobody confirmed it yet), `unavailable` |
| crowd | `Not Busy`, `Busy`, `Very Busy`, `Unknown` |
| doctor state | `in`, `break`, `out`, or `null` when not marked today |

## Addresses

| Address | Who | Sends | Answers |
| --- | --- | --- | --- |
| `GET /api/status` | Everyone | | Public status, below |
| `GET /api/me` | Everyone | | `{ user }`, or `{ "user": null }` when signed out |
| `POST /api/login` | Everyone | `{ email, password }` | `{ user }` and the cookie. 401 when wrong |
| `POST /api/logout` | Everyone | `{}` | `{ "ok": true }` |
| `POST /api/password` | Signed in | `{ current, next }` | `{ "ok": true }`. `next` has 12 to 128 characters |
| `GET /api/desk?facility=` | That facility's staff | | The desk, below |
| `PUT /api/desk/service` | That facility's staff | `{ facility, service, version, today, crowd, waiting, cutoff, reason }` | The saved service, as in the desk |
| `PUT /api/desk/details` | That facility's staff | `{ facility, version, doctorIn, note, doctors }` | The saved details, as in the desk |
| `GET /api/staff?facility=` | That facility's manager | | `{ staff: [{ id, name, email, role, active, addedAt }] }` |
| `POST /api/staff` | That facility's manager | `{ facility, name, email, password }` | The new list |
| `PATCH /api/staff` | That facility's manager | `{ facility, userId, active }` | The new list |
| `GET /api/handoff` | Signed in | | `{ "ready": false }` when Gemini is not set up |
| `POST /api/handoff` | That facility's staff | `{ facility }` | `{ order: [{ service, brief }] }` |

- `user` is `{ id, name, email, facilities: [{ facility, role }] }`. `role` is `manager` or `staff`.
- `reason` and `doctors` can be missing from a save. `doctors` is `[{ id, state, note }]` for every doctor of the facility, or `null` to keep them.
- The handoff is optional. With `ready: false` the Staff Desk still shows its own list.

### `GET /api/status`

```json
{
  "now": "2026-12-29T02:10:00.000Z",
  "facilities": [
    {
      "facility": "jrbgh",
      "live": true,
      "doctorIn": true,
      "note": "",
      "detailsAt": "2026-12-29T01:00:00.000Z",
      "sample": false,
      "doctors": [
        { "service": "consultation", "name": "...", "specialty": "...", "state": "in", "note": "", "placeholder": false }
      ],
      "services": [
        {
          "service": "consultation",
          "today": "confirmed",
          "todayAt": "2026-12-29T00:30:00.000Z",
          "crowd": "Busy",
          "crowdAt": "2026-12-29T01:45:00.000Z",
          "cutoff": "4:00 PM",
          "sample": false
        }
      ]
    }
  ]
}
```

- `now` is the server's time and is required. Without it, the website shows no status at all.
- `reason` is added to a service only when `today` is `unavailable` and staff gave one.
- `live` is `false` for a facility that does not take part. All its values are then empty.
- Never include staff names, emails or the number of people waiting.

### `GET /api/desk`

```json
{
  "facility": "jrbgh",
  "kind": "hospital",
  "doctorIn": true,
  "note": "",
  "detailsAt": "2026-12-29T01:00:00.000Z",
  "detailsVersion": 3,
  "sample": false,
  "doctors": [
    { "id": "uuid", "service": "consultation", "name": "...", "specialty": "...", "placeholder": false, "state": "in", "note": "" }
  ],
  "services": [
    {
      "service": "consultation",
      "today": "confirmed",
      "todayAt": "2026-12-29T00:30:00.000Z",
      "crowd": "Busy",
      "crowdAt": "2026-12-29T01:45:00.000Z",
      "waiting": 14,
      "lastCrowd": "Busy",
      "lastCrowdAt": "2026-12-29T01:45:00.000Z",
      "cutoff": "4:00 PM",
      "version": 5,
      "sample": false,
      "ranges": { "busyFrom": 10, "veryBusyFrom": 25 },
      "history": [
        {
          "at": "2026-12-29T01:45:00.000Z", "by": "Staff name",
          "fromCrowd": "Not Busy", "crowd": "Busy",
          "fromCutoff": "4:00 PM", "cutoff": "4:00 PM",
          "fromToday": "confirmed", "today": "confirmed"
        }
      ]
    }
  ]
}
```

- `kind` is `hospital` or `health_center`. `ranges` comes from `facility_crowd_ranges`, or `crowd_ranges` when the facility has none. The numbers above are only an example.
- `history` has the 5 newest changes, newest first. `reason` is added as in the public status.
- `lastCrowd` and `lastCrowdAt` keep the saved level after it is too old to show.

## Rules

- Everything about "today" counts only on the day it was saved, in Philippine time. After that a service is `scheduled`, and doctors are `null`.
- A crowd level counts for 2 hours, and only while the service is `confirmed`. After that it is `Unknown`, with `crowdAt` and `waiting` as `null`.
- Only what changed gets a new time. A new cutoff must not make an old crowd level look new. A save that changes nothing means "still correct" and refreshes both times.
- `unavailable` always clears the crowd level and the number waiting.
- **Two people saving at once:** each save sends the `version` it started from. If the row has a newer one, answer 409 with `{ error, current }`, where `current` is the newer service or details. Otherwise add 1 to the version.
- When doctors are listed, work `doctorIn` out from them: `true` if any is in or on a break, `false` if all are out, otherwise `null`. Skip doctors of a service that is `unavailable` today.
- Limits: note 200 characters, reason 120, doctor's note 60, name 80, waiting 0 to 999.
- Check for each request that the person still works at that facility. Answer 403 if not.
- A manager's own access cannot be changed through the API.

## Database

The tables and security rules are in [sql/](sql/README.md). That page also says how to connect if you use them as they are.
