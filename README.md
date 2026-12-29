# OroCare

OroCare is a website that helps people in Cagayan de Oro check a clinic or hospital before they travel. It covers nine facilities, in English, Bisaya and Filipino.

> **Beta.** Do not use it to decide where to go for care. Opening and closing times are made up, and any demo statuses are too. Phone numbers and links were checked against public sources on 23 Dec 2026 but not confirmed by phone.

## Run the website

You need Node.js 22 or newer. Open PowerShell in this folder, then run these one at a time.

```powershell
cd orocare-frontend
```

First time only:

```powershell
npm install
```

```powershell
npm run dev
```

Open http://localhost:5173. Press `Ctrl+C` in PowerShell to stop.

**There is no backend in this folder.** The website opens, but it says that live status is not available, and staff cannot sign in. Both work once a backend answers at `http://127.0.0.1:8787`. [API.md](API.md) says what it must do.

## What it does

**Patients** (no login)

- Search by facility, barangay or service, or type an everyday phrase such as "magpabakuna". The website asks which service you mean.
- If the phrase sounds like an emergency, it shows a button to call 911 and the emergency contacts.
- Choose one or more services at the top. The list then shows only the places where at least one of them is available now, and each card shows only the chosen services. With several, places that have all of them come first. Places that have not confirmed the service yet are in a last group, "Not Confirmed Yet, Call First". With none chosen, a card says how many services are available. Pressing a service on a card opens a small window about that service only: how busy it is, the cutoff, what to bring and its doctors. **Details** has three tabs: **Services** (available, not confirmed yet, not available with the reason, and closed), **Doctors** (who is available, on a break or not in, with a note such as "Available until 3:00 PM") and **Visit Info** (location, booking and "Save as My Hospital").
- After 1 hour, a crowd level says that it may have changed, and "In a Rush" no longer counts it. After 2 hours it disappears and becomes "Unknown".
- Get directions on a map. A location is asked for only there and in "In a Rush", and is never saved. People from outside Cagayan de Oro can use it too.
- See how much time is left when the cutoff is an hour away or less. Google Maps shows the travel time.
- Use "In a Rush" to find the nearest places that are Not Busy for one or more services.
- Use "Plan My Visit", which appears once two or more services are chosen, for several services at one facility: what the place does not have today, what closes first and what to bring. The patient chooses the order.
- See what to bring and how to book.
- Save one hospital or health center as "My hospital" with the star in its details. Pressing the star again unsaves it. It stays at the top of the page and has a star in the list, and "Plan My Visit" starts there. It does not change the order of the list or "In a Rush". It is saved only in that browser.
- Read the privacy notice from the bottom of the page.

**Staff** sign in to the Staff Desk. Patients see no button for it: add `#staff` to the website address. The patient bar at the top is hidden there, and "Patient page" goes back. Staff see only their own facility.

The desk has three tabs: **Services**, **Doctors** and **Account**. A dot on a tab means that something there is not saved.

- Answer "Available Today?" for each service: Yes, No or Not confirmed. It starts as Not confirmed each day. With No, staff can give a reason that patients can read, and the doctors of that service are grayed out.
- Type how many people are waiting. The website suggests Not Busy, Busy or Very Busy. Patients never see the number.
- After 1 hour 30 minutes, the Staff Desk asks if a crowd level is still right. "Still the same" keeps it for 2 more hours.
- Mark each doctor of each service as In, On a Break or Out, with an optional short note. Patients see the name, status and note. Real names need the facility's agreement.
- Set the cutoff and a short advisory. The desk warns when the advisory is from an earlier day.
- See what a colleague saved on another computer within about a minute.
- Open **Shift handoff** to see what the next clerk should check. Gemini can suggest the order if the backend offers it.

**Facility managers** can also add staff accounts and turn a person's access on or off.

## Folders

| Folder | What is inside |
| --- | --- |
| `orocare-frontend/` | The website |
| `sql/` | The database tables and security rules. See [its README](sql/README.md) |

Other documents:

- [API.md](API.md): what the backend must answer, for the backend/database lead
- [What changed on the website](orocare-frontend/CHANGES.md)
- [Translations to check](orocare-frontend/TRANSLATIONS-TO-CHECK.md)

## What is sample

- **Opening and closing times** in `orocare-frontend/src/data/facilities.js` are made up. The patient page does not show them.
- **Crowd ranges** (how many people waiting means Busy) in `sql/003_reference_data.sql` are starting values. No facility has confirmed them.
- **The cutoff clock** starts at 10:10 AM. "Updated" times and the 2-hour limit use the real time.

## Where to change things

| To change | Open |
| --- | --- |
| Facility names, phones, links, services, closing times | `orocare-frontend/src/data/facilities.js` |
| Website demo clock | `orocare-frontend/src/js/clock.js` |
| Words the search box understands | `orocare-frontend/src/js/phrase-search.js` |
| Where the website looks for the backend while developing | `orocare-frontend/vite.config.js` |

If you change a facility's services, change the database list too. See [sql/README.md](sql/README.md).

## Not ready for real use

- [ ] Build the backend in [API.md](API.md), and choose where it and the website run.
- [ ] Set up database backups.
- [ ] Make real staff accounts, and add password reset by email.
- [ ] Get a legal and privacy review. The privacy notice is a draft.
- [ ] Have a nurse check the emergency and service phrases.
- [ ] Have native speakers check the Bisaya and Filipino wording.
- [ ] Have each facility confirm its services, cutoffs, closing times and crowd ranges.
- [ ] Turn off the demo clock: `DEMO_CLOCK` in `orocare-frontend/src/js/clock.js`.
- [ ] Test the handoff with the real Gemini, and set a spending limit on the key.
- [ ] Call each facility to confirm its phone number and how to book. Carmen Barangay Health Center has no confirmed number.
- [ ] Test on real phones, and in Safari and Firefox.