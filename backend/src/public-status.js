// What patients see. Values are picked one by one, so staff-only columns can never slip out.
import { crowdIsCurrent, doctorNote, doctorState, isToday, reasonOf, SERVICES, todayOf } from "./rules.js";

const iso = (date) => (date ? date.toISOString() : null);

function publicService(row, now) {
    if (!row.takes_part) {
        return { service: row.service, today: "scheduled", todayAt: null, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false };
    }
    const today = todayOf(row, now);
    const current = crowdIsCurrent(row, now);
    return {
        service: row.service,
        today,
        todayAt: today === "scheduled" ? null : iso(row.today_at),
        crowd: current ? row.crowd : "Unknown",
        crowdAt: current ? iso(row.crowd_at) : null,
        cutoff: row.cutoff,
        sample: row.is_sample,
        ...(reasonOf(row, now) && { reason: reasonOf(row, now) }),
    };
}

const publicDoctor = (row, now) => ({
    service: row.service, name: row.name, specialty: row.specialty,
    state: doctorState(row, now), note: doctorNote(row, now), placeholder: row.is_sample,
});

function publicFacility(row, services, doctors) {
    if (!row.takes_part) {
        return { facility: row.code, live: false, doctorIn: null, note: "", detailsAt: null, sample: false, services };
    }
    return {
        facility: row.code,
        live: true,
        doctorIn: row.fresh ? row.doctor_in : null,
        note: row.fresh ? row.note : "",
        detailsAt: iso(row.updated_at),
        sample: row.is_sample,
        ...(doctors.length && { doctors }),
        services,
    };
}

export async function readPublicStatus(pool, now) {
    const { rows: facilities } = await pool.query(`
        select f.code, f.takes_part, d.doctor_in, d.note, d.updated_at, d.is_sample
        from facilities f join facility_details d on d.facility = f.code
        order by f.code`);
    const { rows: services } = await pool.query(`
        select s.facility, f.takes_part, s.service, s.today_state, s.today_at, s.crowd, s.crowd_at, s.cutoff, s.is_sample, s.reason
        from service_status s join facilities f on f.code = s.facility`);
    const { rows: doctors } = await pool.query("select * from public_doctors()");
    services.sort((a, b) => SERVICES.indexOf(a.service) - SERVICES.indexOf(b.service));
    return {
        now: now.toISOString(),
        facilities: facilities.map((row) =>
            publicFacility(
                { ...row, fresh: isToday(row.updated_at, now) },
                services.filter((s) => s.facility === row.code).map((s) => publicService(s, now)),
                doctors.filter((d) => d.facility === row.code).map((d) => publicDoctor(d, now))
            )),
    };
}
