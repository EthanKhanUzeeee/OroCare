// Compares what patients reported with what staff posted. Only reads: nothing here changes a facility.
// Uses the real time, not the demo clock, because reports are made by real people at real times.
import { LEVELS } from "./report-api.js";
import { REPORT_HIDE, STAFF_LEVEL_EXPIRY } from "./report-settings.js";
import { serviceStatus } from "./service-status.js";

// The staff level for this service if it is still fresh, or null. Sample data has no savedAt and counts as fresh.
export function currentStaffLevel(facility, service) {
    const { crowd, savedAt } = serviceStatus(facility, service);
    if (!LEVELS.includes(crowd)) return null;
    if (savedAt && Date.now() - savedAt >= STAFF_LEVEL_EXPIRY) return null;
    return crowd;
}

// The one patient total to show for these services, or null. The newest wins.
// kind: "same" = agrees with staff, "changed" = disagrees, "new" = staff have no current level
export function pickPatientLine(facility, services, totals) {
    const now = Date.now();
    const newest = totals
        .filter(
            (row) =>
                row.facility === facility.id && services.includes(row.service) &&
                now - row.reportedAt < REPORT_HIDE &&
                // Patients who reported before the last staff update of this service were judging the old status
                row.reportedAt >= (serviceStatus(facility, row.service).savedAt || 0)
        )
        .reduce((best, row) => (best && best.reportedAt >= row.reportedAt ? best : row), null);
    if (!newest) return null;

    const staffLevel = currentStaffLevel(facility, newest.service);
    let kind = "new";
    if (staffLevel) kind = staffLevel === newest.level ? "same" : "changed";
    return { ...newest, kind, minutesAgo: Math.max(0, Math.floor((now - newest.reportedAt) / 60000)) };
}
