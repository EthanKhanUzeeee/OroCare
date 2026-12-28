// Opens the Staff Desk. This website has no patient page.
import "../css/styles.css";
import { facilities } from "../data/facilities.js";
import { onEachMinute } from "./clock.js";
import { createStaffDesk } from "./staff-desk.js";

const staffDesk = createStaffDesk(document.getElementById("view-staff"), { facilities });
staffDesk.open();

// Also runs when the person returns to the tab
onEachMinute(() => staffDesk.refresh());

const privacyNotice = document.getElementById("privacy-notice");
document.getElementById("btn-privacy").addEventListener("click", () => privacyNotice.showModal());
privacyNotice.addEventListener("click", (e) => {
    if (e.target === privacyNotice || e.target.closest("[data-privacy-close]")) privacyNotice.close();
});
