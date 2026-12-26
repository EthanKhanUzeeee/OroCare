# OroCare frontend: what changed

Run it with the backend: `npm run beta` in `backend`. Steps are in `../README.md`. `npm run dev` alone also opens the site, but it says that live status is not available.

## 27 Dec 2026: trusted health facility
- A patient can save one trusted hospital or health center, with "Have a hospital you trust? Save it here." at the top of the main page.
- It shows in one slim bar that stays under the header. A tap opens its details, with "Plan my visit" as the main button there. "Change my trusted place" is in the list at the end.
- "Plan my visit" goes to the trusted place for every service it has, and to other places only for what it does not have. A checkbox on the first screen turns this off for that plan.
- When the trusted place cancels a service today, that service moves to "Another day". The plan does not switch to another place by itself.
- With the PhilHealth free check-up (YAKAP), the check-up stays at the registered clinic.
- Only which place it is gets saved, in that browser. The privacy notice says so.
- Where to edit: the bar and the screen to choose in `src/js/trusted-bar.js`, saving in `src/js/trusted-place.js`, the planning rule in `src/js/trip-plan.js`.

## 27 Dec 2026: "Plan my visit" uses your location
- The work from `main` is now in this branch, so the barangay list and the barangay map are gone here too.
- "Where are you coming from?" is now the "Use my location" button. A location shared on the main page counts, so nobody is asked twice.
- If the location is off, "Plan without my location" still makes a plan. Its times start at the first place, and it cannot tell which place is nearest.
- The services are in the same order as on the main page.
- Where to edit: the question in `src/js/plan-view.js`, the rules in `src/js/trip-plan.js`, the words in `src/js/plan-text.js`.

## 26 Dec 2026: location only, new service order, clearer window and new pictures
- The barangay list is gone. "Use my location" is the only way to say where you are, on the main page and in the list of one service. Someone who blocks location gets no distances or best match, but still sees every place.
- Services: "View all services" is first, then General Consultation, Medicine Refill, Lab Tests, Medical Certificate and Child Vaccination. The rest open behind it. The order is in `src/js/patientView.js` (`MAIN_SERVICES`, `EXTRA_SERVICES`).
- The window of a place has one card per topic: time and line, address, what to bring, booking, other links. The phone number and Directions stay at the bottom (`src/js/facility-details.js`).
- New pictures for the services in `src/js/service-art.js`. Green leads, and orange is only a small detail.
- Phones only share a location on `https` or `localhost`.
- New Bisaya and Filipino wording is a draft. See `TRANSLATIONS-TO-CHECK.md`.

## 26 Dec 2026: simpler details of a place
- The Call button now shows the phone number itself, next to Directions. Only the first number of a place shows. The others stay in `src/data/facilities.js` (`morePhones`).
- The address and "Emergency room open 24/7" are above these buttons.
- "Contact and location" became "Booking": how to book, and the links to the doctors, the website and Facebook.
- "Where are you?" is gone from this window. The main page still asks it.
- Where to edit: `src/js/facility-details.js`.

## 26 Dec 2026: "Use my location" shows where you are
- After it finds you, a card shows the name of your barangay, how accurate that is, and a small map with you in the middle and the health facilities around you.
- When the phone or computer is not sure, the card says "near", or "rough area" when it can be off by more than 5 km. Computers are often less exact than phones.
- The map is drawn in the browser. The location goes to Google only when someone taps "See it on Google Maps".
- Where to edit: the card and its words in `src/js/my-location.js`, the borders in `src/data/barangay-shapes.js`.

## 26 Dec 2026: directions in "Plan my visit"
- The plan opens one stop at a time. Later stops are short cards, with "What to bring" one tap away.
- "Get directions" opens Google Maps in a new tab. It is only a link, so it needs no key and costs nothing. Google Maps starts from where the phone is.
- "Done" finishes the stop and opens the next one. When that is in the same place, it says so and shows no directions.
- "Not done yet" is only on the newest finished stop.
- After the last stop, a card says "You did it!" with confetti for a few seconds. With reduced motion on, there is no confetti.
- Where to edit: the cards in `src/js/plan-view.js`, the words in `src/js/plan-text.js`.

## 26 Dec 2026: moving map in the hero
- Computers and tablets: the map fills the whole hero. The camera goes low from pin to pin, rises to the view from above, and repeats (`src/js/city-map.js`).
- Phones: a shorter hero made for slow phones. The map is drawn once and stays still. The pins take turns floating up, 3.5 seconds each, and the bar under the map shows how busy that place is. Tap the bar to open the place.
- The bar shows the service that is chosen, or General Consultation when none is chosen. A place without that service shows its first one.
- Both stop when the page covers them, and both have a pause button.
- On a slow computer or a very wide screen, the map lowers its own detail (less sharp, then no grid lines) and skips ahead, so it does not turn into slow motion.
- If a computer is set to "reduce motion", the map starts still, with a play button to start it. Before, it was still and had no button.

## 25 Dec 2026: new look and new patient page
- New brand: Spring mint, pine green and orange, with Outfit for headings. The colors are in `tailwind.config.js`, the shared button and card styles in `src/css/styles.css`.
- One card now asks everything: the search box, the service, where you are and your travel time. It replaces the separate "Nearest place for you" and "Will I make the cutoff?" sections.
- The list is sorted: places that suit come first, nearest and least busy on top. The first one is marked "Best match" when it is confirmed today, not Very Busy, and can be reached before the cutoff. The rules are in `src/js/recommend.js`.
- "Leave by" is the cutoff minus the trip minus 15 minutes, rounded down to 5 minutes (`leaveBy` in `src/js/cutoff.js`). With no travel time given, the trip is estimated from the distance.
- Cards are shorter. All services, booking, doctor, "Try another place" and "Save visit summary" are inside "See details".
- Compare: tick two places, then press Compare. It opens the same compare screen, with the travel times filled in.
- The Emergency window now lists every facility with an ER, nearest first, each with a Call button. **Confirm by phone that each ER is really open 24/7.**
- New Bisaya and Filipino wording is in `src/js/finder-text.js` and is still a draft.

## 25 Dec 2026: local beta with a real backend
- The website now reads every status from the backend, and checks again every 30 seconds. Nothing is saved in the browser. If there is no answer, the page says so and does not show made-up values (`src/js/status-api.js`, `src/js/service-status.js`).
- It runs only on your own computer. It is not online yet.
- Each service first shows today's state: "Confirmed today", "Scheduled, not confirmed" or "Not available today". The crowd level shows only when it is confirmed.
- A crowd level disappears after 2 hours and becomes "Line unknown". It never stays from yesterday.
- Staff Desk: staff sign in and see only their own facility (`src/js/staff-desk.js`). They can confirm all services with one button and change their password. If someone else saved first, they see the newer values and keep what they typed.
- Staff type how many people are waiting. The site suggests a level from the ranges in the criteria sheet (`src/js/crowd-level.js`). Staff can choose another level. Patients never see the number. No facility has confirmed the ranges yet.
- Facility managers can add staff accounts and turn access on or off (`src/js/staff-accounts.js`).
- The search box understands everyday phrases in Bisaya, Filipino and English, and asks "Do you mean …?". If a phrase may be an emergency, it shows "Call 911" and the emergency contacts. It uses fixed word lists, no AI, and nothing typed leaves the phone (`src/js/phrase-search.js`). **A nurse has not checked the lists yet.**
- "Try another place" shows up to 2 other facilities when the chosen service is Very Busy, closed or not available today.
- "Save visit summary", inside "See details", saves a text file with the status, address, phone and what to bring.
- New privacy notice at the bottom of the page, and a beta banner at the top (`src/js/privacy-notice.js`). The notice is a draft and needs a legal review.
- Shift handoff now needs a staff sign-in, and the server reads the facts from the database. The shared staff code is gone. The Gemini key moved to the backend.
- Sample statuses are marked on the Staff Desk. They get fresh times when the beta starts.

## 25 Dec 2026: nearest place, map inside the site, new labels
- The crowd labels are now "Not Busy", "Busy" and "Very Busy" everywhere, including the Staff Desk and the shift handoff. Levels saved with the old words are converted. "Unknown" still shows when staff do not know.
- New section "Nearest place for you" (`src/js/nearby-section.js`). The patient chooses a service, then shares a location or picks a barangay, and sees up to 3 places.
- It never recommends a place that is Very Busy, Unknown, has no doctor today, was updated over 2 hours ago, or would be reached after the cutoff. Nearest comes first, and Busy counts as 2 km farther. The rules are in `src/js/recommend.js`.
- "Choose this" and "Get directions" open Google's map inside the site with the way there (`src/js/route-map.js`). "Start in Google Maps" opens live navigation.
- The map works without a key. For the official Google version, put `VITE_GOOGLE_MAPS_KEY` in `.env.local`, and limit that key to your website address in Google Cloud.
- Phones only share a location on `https` or `localhost`. Picking a barangay always works.
- Distances and minutes on the cards are estimates. Google's map shows the real ones.
- Removed: Linya Check, with "I'm here now", "Still there" and "Not there", and its counts on the Staff Desk and in the shift handoff.

## 23 Dec 2026: Shift handoff with Gemini
- Each facility on the Staff Desk has a "Shift handoff" button. It lists the facility's services, oldest update first, with the crowd level, cutoff and up to five recent changes. "Review" jumps to that service.
- "Ask Gemini" suggests an order and writes one short sentence per service. Staff can copy it. It never changes a status.
- A draft disappears after 5 minutes, or as soon as a status or cutoff changes.
- Only numbered statuses, times and recent changes go to Google. Names, notes and doctor details never leave the browser.
- If Gemini is off, slow or gives a bad answer, the list still works.
- The Gemini key stays on the server. On 25 Dec 2026 this moved to `../backend/src/handoff.js`, and the staff login replaced the staff code.
- **Not tested with the real Gemini yet.** It was tested with a pretend one, because there is no key. Setup steps are in `../README.md`.
- Staff changes are now remembered as a short history. Since 25 Dec 2026 it is in the database, not in the browser.

## 23 Dec 2026: crowd level and cutoff per service
- Each service at a facility now has its own crowd level, cutoff and "Updated" time. Before, there was one for the whole facility.
- Staff Desk: one row per service with its own Save button. Saving one row changes nothing else, and nothing being typed is lost. "Doctor in today" and the advisory have their own Save.
- A cutoff must be a time like "2:00 PM". Staff cutoffs now win over the sample ones. Before, the samples hid them.
- Patient cards: with no service chosen, each service in the list shows its own level. With a service chosen, the card shows that service's level.
- "Not Busy" and "facilities not busy now" count a facility only if a service is Not Busy and not past its cutoff.
- "Updated" shows the real time after staff save.
- At first this was saved only in the browser. Since 25 Dec 2026 it is in the database, and the sample cutoffs are in `../backend/src/sample-data.js`.

## 23 Dec 2026: cutoff check and compare trips
- New "Will I make the cutoff?" bar replaces the travel time stepper. Pick 20, 45 or 75 minutes, or type your own (1 to 300). Nothing is picked at first, so cards only say if walk-ins are closed.
- "Compare trips" opens two facilities side by side (`src/js/compare-view.js`) with arrival time, cutoff, a clear status, phone and a printable page.
- Demo clock: the app starts at 10:10 AM on each page load. For real use, set `DEMO_CLOCK` to `false` in `src/js/clock.js`.
- The cards and the compare screen share the same cutoff rules (`src/js/cutoff.js`).
- "Service ends" times (`closes` in `src/data/facilities.js`) are samples. Replace them with real ones.
- Carmen still has no confirmed phone number, so its card gives the City Health Office number.

## 23 Dec 2026: logo, colors, services and booking
- New vector logo (`public/images/logo-mark.svg`). Teal, orange and navy colors now come from it. One typeface: Figtree.
- Services are a 3-column grid with drawings (`src/js/service-art.js`). The drawings are thin teal lines with one orange detail each, on white tiles with a soft shadow. "View all services" opens the last row. Tap a chosen service again to clear it.
- Each card says how to book, with one button to the facility's own website if it has one. It opens the page for the chosen service when we have one.
- Phone numbers and links always come from `src/data/facilities.js`.
- Added `backend/` and `sql/`. They had only guides then.
- New Bisaya and Filipino wording is a draft. Ask native speakers.

## Earlier clean-up
Only what is still true of the site today.
- The hero keeps its original dark green background with the gold river line. The search box is the first control in it.
- Facility photos are small thumbnails. Crowd levels always have words, never color alone.
- Fixed: the page title and headline said "Find Care in OroCare".
- Fixed: the cutoff check ignored each facility's real cutoff time.
- Fixed: the search box lost focus while typing, because the page redrew itself.
- Fixed: typed text is escaped, so it cannot inject HTML (`src/js/escape-html.js`).

## Not on the site
Older notes listed these, but they are not in the website now:
- The "Still accurate" button. Staff can press Save again without changes instead.
- City Health Office notices that override a facility's status
- City requests to verify a line, which the older handoff included

## Files not used
Nothing on the site loads these. They were left in place.
- `src/js/staffView.js`: the old Staff Desk, from before staff sign-in
- `server/shift-handoff.js`, its test `server/shift-handoff.test.js` and `api/handoff.js`: the old handoff server. `npm test` still runs the test. The file `src/js/shift-handoff.js` has a similar name but **is** used
- Linya Check: `src/js/patient-line.js`, `src/js/report-api.js`, `src/js/report-card.js`, `src/js/report-section.js`, `src/js/report-settings.js`, `src/js/report-text.js` and `src/js/map-link.js`
- `src/js/helpers.js` and `src/data/translations.js`
- The `crowd`, `cutoff`, `cutoff24`, `doctorIn`, `note` and `updatedAt` values in `src/data/facilities.js`. The backend's values replace them
- `public/images/hero.avif`, `logo.png` (1.5 MB) and `logo.svg`

## Check before you present
- Open the map of each of the 9 facilities once and check the pin. Least certain: Carmen Barangay Health Center, Saint Francis and ACE.
- The City Health Office card says "Hayes St., beside City Hall complex". Its own website says City Health Street. Confirm and fix.
- Bisaya and Filipino wording is a draft. The full list is in `TRANSLATIONS-TO-CHECK.md`.
- Crowd levels, doctor status, cutoffs and closing times are samples. Phone numbers are not confirmed by phone.
- Sample crowd levels become "Line unknown" after 2 hours. Run `npm run reset-samples` in `backend` just before you start.
- The clock is a demo. Cutoffs are checked as if the page opened at 10:10 AM.

## 25 Dec 2026: simpler to scan

- Cards show only what helps to choose: name, distance, line, when to leave, and three buttons.
- With a service chosen, the top 3 places come first, then "Show all".
- Details open in their own panel (`src/js/facility-details.js`) with a heading for each group.
- Compare is one table with both places side by side, on phones too. Its boxes appear only after "Compare places".
- Travel time is folded away. "What to bring" moved into the details panel.
- The version before this is in `design/site-backup-before-simplify`.
- Every card shows all its services and how busy each one is (`busyGrid` in `src/js/patientView.js`). Green, amber and red are used only for a current level; closed, not today and unknown are grey.
- The "See 9 places" button only scrolled, so it is now the answer itself (`answerPanel` in `src/js/patientView.js`): the best place right now, its level, when to leave, Directions and Call. Before that it says what is still missing.
- Picking a service opens a panel (`src/js/service-panel.js`) with every place that offers it, its level and when to leave, grouped as Can go now, Call first, and Too late or not available.

## 25 Dec 2026: city map in the hero

- The top of the patient page shows the real shape of Cagayan de Oro. It starts on the whole city, glides down to the facilities, and the OroCare markers pop in. Then each one grows in turn and shows its name (`src/js/city-map.js`).
- **Adding a facility:** give it a `lat` and `lng` in `src/data/facilities.js`. It gets a marker, the count goes up and the view widens to fit. A place without a location, or outside the city, gets no marker.
- There is a pause button. Phones set to "reduce motion" get a still map.
- The outline and river are in `src/data/city-outline.js`, from OpenStreetMap. Its license needs the credit under the map to stay.
- The hero stays in place while the "What do you need today?" card and the rest of the page slide up over it. Scrolling back up shows it again (`.hero` and `.sheet` in `src/css/styles.css`). The map animation rests while it is covered.
- As the card covers the hero, the hero shrinks back and fades. On the way up it pops out again with a small bounce (`tuckHero` in `src/js/patientView.js`). Phones set to "reduce motion" skip this.

## 25 Dec 2026: tap a service on a facility card

- Each service box on a facility card is now a button. It opens that service at that facility: how busy it is, when to leave, Call, Directions, a barangay picker, what to bring, and how to visit (`src/js/facility-details.js`).
- "Other places with ..." lists every facility with the same service. "All services at ..." opens the full details, where each service can be tapped too.
- In the list of places for a service, tapping a place now opens that service there, instead of the full details.
- Looking at a service this way does not change the service chosen on the page.

## 26 Dec 2026: planning rules for "Plan my visit" (phase 1)

- One set of rules plans a trip with up to four stops: check-up, lab test, medicine and medical certificate (`src/js/plan-route.js`). It picks the places and the order, and says what has to wait for another day.
- It follows the Multi-Stop Care Route guide. The guide's 10 examples and extra checks are in `server/plan-route.test.js`.
- It uses the site's own names: `consultation`, `lab`, `refill` and `medcert`, and `unavailable` instead of "cancelled".
- Added to the guide: a "finished" message when every stop is done, and a reason code for each stop that moves.
- A place with no opening hours or cutoff is left out of the plan. If the trip home is not known, the last ride answer is "not known".
- **Still needed:** real opening hours, and which places give free medicine under the PhilHealth benefit.
- Gemini is not used for patients. Google's terms do not allow it in apps that people under 18 are likely to use.

## 26 Dec 2026: "Plan my visit" screens (phase 2)

- A "Plan my visit" button under the services opens three screens: what you need, a few questions, then the plan (`src/js/plan-view.js`, words in `src/js/plan-text.js`).
- The plan shows each stop in order, with the place, when to arrive, the cutoff, today's status, what to bring and a Call button. Stops that do not fit go under "Another day" with the reason.
- Every yes or no question has to be answered. The site never fills one in for the patient.
- **Opening times are sample data:** every facility has `opens: "8:00 AM"` in `src/data/facilities.js`. Replace each one with the real time.
- Travel times are the site's own estimates by car. Costs always say "Not known. Call to ask."
- With the PhilHealth free check-up benefit, medicine always goes to "Another day", because the site does not know who gives it for free.
- Answers stay in the open page only. They are never saved, sent or put in the web address. The privacy notice now says a barangay is also used to plan a visit.
- Directions, print and last ride home are phase 4.
- `src/js/trip-plan.js` gives the rules their facts. Its tests are in `server/trip-plan.test.js`.

## 26 Dec 2026: "Plan my visit" follows changes (phase 3)

- When staff change a planned stop (cancelled, not confirmed or a new cutoff), the site plans the stops that are left again by itself. Other phones and tabs see it within about 30 seconds.
- "Your plan changed" says what staff changed and what that did to the plan. The stops it is about are marked "Changed".
- Each stop has a "Done" button. It asks nothing. The stop is kept, and the rest is planned from that place at the current time. "Not done yet" takes it back.
- New messages: "All done", and "No more stops today" when the rest has to wait for another day.
- Tested with a real Staff Desk change. **For a demo:** the beta has staff accounts only for JRBGH and Carmen, and JRBGH's sample lab cutoff (10:00 AM) is before the demo clock starts. On the Staff Desk, first set that cutoff to 2:00 PM, make the plan, then cancel the lab. `npm run reset-samples -- --all` in `backend` puts the sample data back.
