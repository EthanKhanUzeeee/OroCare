# OroCare frontend: what changed

Steps to run it are in `../README.md`. Without a backend the site opens, but it says that live status is not available.

## 29 Dec 2026: frontend only
- The backend, its sample data and the hosting setup were taken out of this folder. Older notes below still mention `../backend`; that code is in the Git history.
- What the website needs from a new backend is in `../API.md`. The database files stay in `../sql`.
- The old, unused handoff server (`api/handoff.js` and `server/shift-handoff.js`, with its test) is gone too.

## 28 Dec 2026: the star saves and unsaves
- In the details, the star saves a place and pressing it again unsaves it. The rest of the row opens a window with all the places (`createTrustedPicker` in `src/js/trusted-bar.js`).
- In that window, pressing a place saves it and pressing it again unsaves it. It stays open, and closing it goes back to the details. The old screen with "Remove ..." is gone.

## 28 Dec 2026: Plan My Visit when it helps, and mornings
- "Plan My Visit" shows only with two or more services chosen, under the services. It starts with those services. Each place in its list says how many of them it has now, and the places with the most come first after the saved one.
- When the place, saved or not, cannot do everything today, the plan says what is missing and why, with "Choose Another Place".
- With a service chosen, places that have not confirmed it yet are in a last group, "Not Confirmed Yet, Call First". Before, they were hidden, so early in the morning the list looked empty.
- A place with no confirmed service says so on its card, with the number to call and a button to the emergency window.
- The services come first and the search box is under them. The map is shorter. The offer to save a usual hospital is gone from the top; the button is in the details, and the bar shows once a place is saved.
- "3 services available now" on a card opens the details. The tag on the phone map says how many services are available, not how busy a consultation is.

## 28 Dec 2026: a small window for one service
- Pressing a service on a card opens its own small window, not the details: how busy it is, the walk-in cutoff, what to bring, and the doctors of that service with their status and note. The code is in `src/js/service-details.js`. "Details" still opens the whole facility.
- "Clear" is above the services, on the right. The line under them ("2 chosen") is gone.
- Visit Info has its own icon, and its order is Location, Booking, "Save as My Hospital".
- Staff Desk, Doctors: "Hide Note" closes the note field. A closed note stays as one short line with "Edit Note", because patients still see it. Save is wide and in the center.

## 28 Dec 2026: choose one or more services
- The seven services are in rows of four and three. Each tap adds a service or takes it away, and "Clear" removes them all. The "All services" tile is gone.
- With one service, the list shows only the places where it is available now: confirmed today and before its cutoff. The card shows only that service.
- With several, the places that have all of them come first, then the ones that have some. Each card says which chosen services are not available, closed, not confirmed or not offered.
- With none, every place shows, with only the number of services available now. The details list them.
- "Plan My Visit" starts with all the chosen services. The order is in `orderPlaces` in `src/js/recommend.js`.

## 28 Dec 2026: Details with three tabs, and doctors for patients
- The details window has three tabs. **Services:** Available Services, Not Confirmed Yet, Not Available and Closed. An available service opens to show what to bring. **Doctors:** one box per service, with each doctor's status and note. **Visit Info:** Location, "Save as My Hospital" and Booking. The code is in `src/js/facility-details.js`.
- Patients now see doctors' names. The server gives only the service, name, specialty, status and note (`../sql/006_doctor_status.sql`), and nothing for a facility that does not take part. This replaces the older notes below that say patients never see names.
- Staff can also mark a doctor "On a Break" and add a note such as "Back at 1:00 PM". Status and note count only on the day they were saved. A doctor on a break still counts as in for the facility.
- The doctors of a service that is not available or closed are gray for patients.
- Headings on the patient page now start each main word with a capital letter, in all three languages. The new Bisaya and Filipino is a draft.

## 28 Dec 2026: Staff Desk with three tabs
- **Services:** How to Choose a Level and Services Today. Each card asks "Available Today?": Yes, No or Not confirmed. Only No locks the other boxes, and typing a count changes the answer to Yes. The "Confirm all" button is gone, but the server still answers `/api/desk/confirm-all`. **Doctors:** the doctors of each service, and the advisory. **Account:** Shift Handoff, Change Password, Patient Page, Sign Out, and Staff Accounts for managers. The bar is in `src/js/desk-tabs.js`.
- Each doctor can be marked In or Out, and it is saved on the server (`../sql/004_doctors.sql`). Patients still see one "doctor in" for the facility, and no names. The names are placeholders, not real doctors. There is no screen to add or rename doctors yet.
- The cards on the patient page show only services confirmed today that still take walk-ins. The details window has three new sections: "Not Confirmed Yet", "Closed" (the walk-in cutoff has passed), and "Not Available Today", where each service opens to show the reason. The Bisaya and Filipino are drafts.
- When staff answer No, they can type a reason or tap a common one (`../sql/005_reason.sql`). The reason is shown as typed, in any language.
- The doctors of a service marked No are gray and locked, and do not count for "doctor in". Their marks come back with the service.
- The advisory box wraps and grows with its text.
- "How to Choose a Level" has a new table with the colors of the levels.
- Headings and buttons on the Staff Desk now start each main word with a capital letter.

## 28 Dec 2026: Staff Desk check
- The bar at the top is for patients, so it is hidden on the sign-in page and the Staff Desk. "Go to the patient page" and the browser's Back button leave the desk.
- New look for "Services today": one card per service with its picture, and four boxes of the same size. The dropdowns are our own (`src/js/select-menu.js`), because Safari ignores the height of the usual ones. Each status and level has its own color.
- The numbers behind a level are only in "How to choose a level" now. The card just says "Suggested: Busy".
- A Save button turns solid green when its card has something to save.
- New: 1 hour 30 minutes after a crowd level was set, its row asks if it is still right. "Still the same" keeps it for 2 more hours and leaves anything being typed alone. Sample levels are not asked about.
- The desk reads the statuses again each minute, so two computers at one facility show the same thing.
- An advisory from an earlier day now has a warning, because saving the doctor status shows it to patients again.
- Fixed: every 15 minutes, the online sample refresh made the next save on an open desk fail with "Someone else saved this". The fix is in `../backend/src/seed.js`.
- Fixed: after adding a person who already has an account, the message said to give them the temporary password, which does not work for them.
- A new day starts at midnight in the Philippines, even if the computer is set to another time zone.

## 28 Dec 2026: "My hospital"
- The trusted place is now called "My hospital" or "My health center" on the page. The code still says "trusted".
- The bar shows a status only for a chosen service. It says when the place does not offer it, when there is no doctor today, and how old the crowd level is.
- The details window says when the place does not offer the chosen service, and then lists nothing to bring for it.
- A place can be saved from its details window too. The saved place has a star in the list, and the order of the list stays the same.

## 27 Dec 2026: graphics from the main repo, and a trusted health facility
- From the `main` branch of OroCare: the colored service pictures (`src/js/service-art.js`), the faster hero map (`src/js/city-map.js`), the phone hero with a name tag over the pin (`src/js/phone-hero.js`), and a big photo on the card of each place on wider screens.
- The picture cards "How to use OroCare" from `main` are not included.
- From the `Plan-my-visit` branch: a patient can save one trusted hospital or health center. It shows in a slim bar under the header. A tap opens its details, with "Plan My Visit" and "Change my trusted place".
- A new "Plan My Visit" starts at the trusted place, and the patient can still choose another one. "In a Rush" and the order of the list do not use it.
- Only which place it is gets saved, in that browser. The privacy notice says so.
- Where to edit: the bar and the screen to choose in `src/js/trusted-bar.js`, the rules in `src/js/trusted-place.js`, with tests in `server/trusted-place.test.js`.

## 27 Dec 2026: no more guessed travel times
- OroCare no longer guesses how long a trip takes, so "Leave by", "Leave now" and "You may miss the cutoff" are gone. The directions map shows the distance, and Google Maps shows the travel time.
- Instead, the page shows the walk-in cutoff. When an hour or less is left, it also shows the minutes left and says to check the travel time in Directions. The rule is `checkCutoff` in `src/js/cutoff.js`.
- A place now counts as too late only when its cutoff has passed. "In a Rush" can therefore show a place that is too far to reach in time, so patients should check the travel time.
- The last group in the list is now called "Walk-ins ended or not available".
- The privacy notice says a location is used to sort nearby places and show how far they are.
- In "Plan My Visit", screen readers read the visit aloud after a tap, not each time the minutes change.

## 27 Dec 2026: "In a Rush" and "Plan My Visit" work together
- "In a Rush" takes one or more services, for people in a hurry who need several things done. With one service, it works as before.
- With several, it shows the places that are Not Busy for all of them, nearest first. If there are none, it shows the next best: places that offer all of them with most Not Busy, then places that offer all of them however busy, then places that can do the most of them today. It says why, and what each place cannot do. The rule is `rushPlaces` in `src/js/recommend.js`, with tests in `server/rush.test.js`.
- With several services, each place has a "Plan My Visit" button. The plan opens with the place and the services filled in, and "Back to the list" returns to the same choices.
- "Plan My Visit" shows every service, and marks the ones the place does not offer.
- The booking links in the details window open the real pages from `src/data/facilities.js`.
- The details window no longer lists all services. They are on the facility's card.
- The patient page shows short update times, like "8m ago" (`src/js/time-ago.js`).
- The new Bisaya and Filipino wording is a draft. It is in `TRANSLATIONS-TO-CHECK.md`.

## 27 Dec 2026: "In a rush", a simpler "Plan my visit", and no more comparing
- New: "In a rush", a button at the top of the page. Share a location and choose a service to see the places that are Not Busy now and still take walk-ins, nearest first. An emergency button is at the top. The screen is in `src/js/rush-panel.js`, the rule is in `src/js/recommend.js`.
- "Plan my visit" is now for one facility and the services needed there. It lists the earliest cutoff first, says what to know, such as no doctor today or walk-ins that have ended, and names what to bring. The patient chooses the order. The page is in `src/js/plan-view.js`, the rules in `src/js/plan-rules.js`, with tests in `server/plan-rules.test.js`.
- The old plan with up to four stops at different places is gone, with its questions and its "Change my answers" button.
- Comparing two places is gone.
- The list has three groups: can go now, call first, and too late or not available. No place is marked "Best match" anymore.
- "Try another place" and "Save visit summary" are gone from the details window.
- The Staff Desk has no button on the patient page. Staff add `#staff` to the address of the website.
- Removed files: `compare-view.js`, `location.js`, `plan-route.js`, `service-panel.js` and `trip-plan.js` in `src/js`, and the tests of the old plan. Older notes below still name them.

## 27 Dec 2026: no more barangay picker
- OroCare is also for people from outside Cagayan de Oro, so nobody has to choose a barangay. The "Where are you?" section, its map and the barangay lists are gone.
- Sharing a location is optional. The website asks for it only on the directions map and in "In a rush". Without it, the lists still show how busy each place is.
- "Set my travel time" is gone from the main page. Google Maps shows the travel time.
- The "Live status is not available" message shows once on the main page, under the services.

## 26 Dec 2026: find your barangay on a map (removed on 27 Dec 2026)
- "Where are you?" now opens a full screen with a map, a search box and a list of 111 places: all 80 barangays, 24 places in Uptown, and 7 bordering towns and cities, Iligan among them.
- The lists in the service window, the details window and "Plan my visit" have the same places, in the same groups.
- The map loads only when someone opens it, so the page itself stays light.
- Distances are estimates. Mountain roads may be longer than they look.
- Uptown is not an official barangay. We drew its outline ourselves.
- Where to edit: the places in `src/data/barangays.js`, the map shapes in `src/data/barangay-shapes.js`, the words in `src/js/place-text.js`, the screen itself in `src/js/place-picker.js`.

## 26 Dec 2026: moving map in the hero
- Computers and tablets: the map fills the whole hero. The camera goes low from pin to pin, rises to the view from above, and repeats (`src/js/city-map.js`).
- Phones: a shorter hero made for slow phones. The map is drawn once and stays still. The pins take turns floating up, 3.5 seconds each, and the bar under the map shows how busy that place is. Tap the bar to open the place.
- The bar shows the service that is chosen, or General Consultation when none is chosen. A place without that service shows its first one.
- Both stop when the page covers them, and both have a pause button.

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
- Carmen still has no confirmed phone number. Its Call button dials the City Health Office, (088) 880-3199. Since 28 Dec 2026 the page shows only the number, like every other place (`referTo` in `src/data/facilities.js`).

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
- City Health Office notices that override a facility's status
- City requests to verify a line, which the older handoff included

## Files not used
Nothing on the site loads these. They were left in place.
- `src/js/staffView.js`: the old Staff Desk, from before staff sign-in
- Linya Check: `src/js/patient-line.js`, `src/js/report-api.js`, `src/js/report-card.js`, `src/js/report-section.js`, `src/js/report-settings.js`, `src/js/report-text.js` and `src/js/map-link.js`
- `src/js/helpers.js` and `src/data/translations.js`
- The `crowd`, `cutoff`, `cutoff24`, `doctorIn`, `note` and `updatedAt` values in `src/data/facilities.js`. The backend's values replace them
- `public/images/hero.avif`, `logo.png` (1.5 MB) and `logo.svg`

## Check before you present
- Open the map of each of the 9 facilities once and check the pin. Least certain: Carmen Barangay Health Center, Saint Francis and ACE.
- The City Health Office card says "Hayes St., beside City Hall complex". Its own website says City Health Street. Confirm and fix.
- Bisaya and Filipino wording is a draft. The full list is in `TRANSLATIONS-TO-CHECK.md`.
- Crowd levels, doctor status, cutoffs and closing times are samples. Phone numbers are not confirmed by phone.
- Sample crowd levels become "Line unknown" after 2 hours.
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