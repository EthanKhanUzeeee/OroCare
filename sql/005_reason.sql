-- Why a service is not available today, in the staff's own words. Patients can read it.
-- It counts only while the service is marked unavailable today (see backend/src/rules.js).

alter table service_status add column reason text not null default '' check (char_length(reason) <= 120);
grant update (reason) on service_status to orocare_app;
