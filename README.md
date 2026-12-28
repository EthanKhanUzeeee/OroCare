# OroCare

OroCare is a website that helps people in Cagayan de Oro check a clinic or hospital before they travel. It covers nine facilities, in English, Bisaya and Filipino.

> **Beta with sample data.** Do not use it to decide where to go for care. Crowd levels, doctor status, notes, cutoff times and closing times are made up. Phone numbers and links were checked against public sources on 23 Dec 2026 but not confirmed by phone.

## Run the beta

You need Node.js 22 or newer. Open PowerShell in this folder, then run these one at a time.

**First time only.** Install both parts:

```powershell
cd backend
```

```powershell
npm install
```

```powershell
cd ..\orocare-frontend
```

```powershell
npm install
```

```powershell
cd ..
```

**Every time.** Start the database, the API and the website together:

```powershell
cd backend
```

```powershell
npm run beta
```

Open http://localhost:5188. Press `Ctrl+C` in PowerShell to stop everything. Your data is kept.

To try the Staff Desk, sign in with a beta account. They are listed in `backend/src/beta-accounts.js`. They are pretend accounts, so never use them on a real site.

## Put it online

[DEPLOY.md](DEPLOY.md) has the steps for a free demo on Render and Neon.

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
- Mark each doctor of each service as In, On a Break or Out, with an optional short note. Patients see the name, status and note. The names in the demo are placeholders (`backend/src/sample-data.js`). Real names need the facility's agreement.
- Set the cutoff and a short advisory. The desk warns when the advisory is from an earlier day.
- See what a colleague saved on another computer within about a minute.
- Open **Shift handoff** to see what the next clerk should check. Gemini can suggest the order if it is turned on.

**Facility managers** can also add staff accounts and turn a person's access on or off.

## Folders

| Folder | What is inside |
| --- | --- |
| `orocare-frontend/` | The website |
| `backend/` | The API, the beta starter and the sample data. Start with [its README](backend/README.md) |
| `sql/` | The database tables and security rules. See [its README](sql/README.md) |

Other documents:

- [Backend guide](backend/BACKEND-GUIDE.md): the full plan, and what is left before going live
- [What changed on the website](orocare-frontend/CHANGES.md)
- [Translations to check](orocare-frontend/TRANSLATIONS-TO-CHECK.md)

## What is sample

- **Statuses:** today's state, people waiting, crowd level, cutoff, doctor and note. They are in `backend/src/sample-data.js`. The Staff Desk marks them "Sample data".
- Sample rows get fresh times each time the beta starts. Once staff save a row, it is no longer sample and it stays.
- **Opening and closing times** in `orocare-frontend/src/data/facilities.js` are made up. The patient page does not show them.
- **Crowd ranges** (how many people waiting means Busy) are starting values. No facility has confirmed them.
- **The cutoff clock** starts at 10:10 AM. "Updated" times and the 2-hour limit use the real time.

To give the sample rows fresh times without a restart, open a second PowerShell window in `backend`:

```powershell
npm run reset-samples
```

To replace what staff saved with sample data too:

```powershell
npm run reset-samples -- --all
```

## Turn on Gemini for the Shift handoff

This is optional. The handoff list works without it.

1. Get a key from Google AI Studio.
2. Stop the beta with `Ctrl+C`.
3. In the same window, in the `backend` folder, set the key. Put your own key between the quotes:

```powershell
$env:GEMINI_API_KEY = "your-key"
```

```powershell
npm run beta
```

- The key lasts until you close that PowerShell window. Set it again next time.
- Never share the key, and never put it in a website file.
- Use sample data only while the key is on the free plan. Google may use free plan requests to improve its products.

## Where to change things

| To change | Open |
| --- | --- |
| Facility names, phones, links, services, closing times | `orocare-frontend/src/data/facilities.js` |
| Sample statuses | `backend/src/sample-data.js` |
| Beta accounts | `backend/src/beta-accounts.js` |
| Website demo clock | `orocare-frontend/src/js/clock.js` |
| Words the search box understands | `orocare-frontend/src/js/phrase-search.js` |
| What the server asks Gemini, and its limits | `backend/src/handoff.js` |

If you change a facility's services, change the database list too. See [sql/README.md](sql/README.md).

## Not ready for real use

- [ ] Set up database backups. [DEPLOY.md](DEPLOY.md) puts only a demo online.
- [ ] Replace the beta accounts with real ones, and add password reset by email.
- [ ] Get a legal and privacy review. The privacy notice is a draft.
- [ ] Have a nurse check the emergency and service phrases.
- [ ] Have native speakers check the Bisaya and Filipino wording.
- [ ] Have each facility confirm its services, cutoffs, closing times and crowd ranges.
- [ ] Turn off both demo clocks: `DEMO_CLOCK` in `orocare-frontend/src/js/clock.js` and `OROCARE_DEMO` on the server.
- [ ] Test the handoff with the real Gemini, and set a spending limit on the key.
- [ ] Call each facility to confirm its phone number and how to book. Carmen Barangay Health Center has no confirmed number.
- [ ] Test on real phones, and in Safari and Firefox.