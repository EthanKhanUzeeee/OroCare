# sql

The files that build the OroCare database. SQL is the language used to create and read database tables. The database is Postgres.

You do not run these by hand. `npm run beta` in the `backend` folder applies any file the database does not have yet, in order.

| File | What it does |
| --- | --- |
| `001_tables.sql` | Creates the tables |
| `002_security.sql` | Says who may read or change what |
| `003_reference_data.sql` | Adds the nine facilities, their 41 services and the starting crowd ranges |
| `004_doctors.sql` | Adds the doctors of each service, with their security rules |
| `005_reason.sql` | Adds the reason why a service is not available today |
| `006_doctor_status.sql` | Adds "on a break" and a note for each doctor, and lets patients read them |

## Tables

| Table | What it holds |
| --- | --- |
| `facilities` | The nine facility codes, health center or hospital, and if the facility takes part |
| `service_status` | One row per service at a facility: today's state, crowd level, people waiting, cutoff, times, and the reason when it is not available |
| `facility_details` | One row per facility: doctor in, and the advisory note |
| `service_doctors` | The doctors of each service, who is in, on a break or out today, and a short note. Only that facility's staff can read the table. Patients get the names, statuses and notes through `public_doctors()`. The demo has placeholder names |
| `crowd_ranges` | How many people waiting means Busy or Very Busy, for health centers and for hospitals |
| `facility_crowd_ranges` | A facility's own numbers. These win over `crowd_ranges`. Empty for now |
| `staff_users` | Staff names, emails and password hashes |
| `staff_members` | Who works where, as `manager` or `staff`, and if their access is on |
| `staff_sessions` | Who is signed in |
| `change_log` | Who changed what, and when |
| `schema_migrations` | Which of these files were already applied. Made by the backend |

- No patient data, locations or internet (IP) addresses are stored.
- `is_sample` marks made-up rows. It turns off when staff save the row.
- Names, addresses, phone numbers and links are not here. They are in `orocare-frontend/src/data/facilities.js`.

## How security works

- The API signs in to the database as `orocare_app`, a limited user that owns nothing.
- Row Level Security is on for every table above except `schema_migrations`, which `orocare_app` cannot open at all. This means the database checks each row, even if the API has a bug.
- Staff can change only their own facility, and only under their own name.
- Only a facility's manager can add staff or turn their access on or off. A facility can have only one active manager.
- Nobody can edit or delete the change history through the API.
- Password hashes cannot be read from the table by the API. It can only look up one email at a time to check a sign-in.

## Rules for changes

- Add a new numbered file, for example `007_new_table.sql`. Do not edit a file that was already applied, because the change would be skipped.
- Turn on Row Level Security for each new table, as `002_security.sql` does.
- If a facility's services change, change the website's list too (`orocare-frontend/src/data/facilities.js`).
- Try each file on the beta first, not on a real database.
- Never put passwords or secret keys in these files. The backend makes the database passwords by itself.
