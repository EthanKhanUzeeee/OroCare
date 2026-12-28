-- The doctors of each service, and if each one is in today. Only the facility's own staff can read the table.
-- Patients read a part of it through a function in 006.
-- No doctors are added here. The demo adds placeholder names (backend/src/sample-data.js).

create table service_doctors (
    id uuid primary key default gen_random_uuid(),
    facility text not null,
    service service_code not null,
    name text not null check (char_length(name) between 1 and 80),
    specialty text not null default '' check (char_length(specialty) <= 80),
    place integer not null default 0,
    in_today boolean,
    marked_at timestamptz,
    marked_by uuid references staff_users,
    is_sample boolean not null default false,
    foreign key (facility, service) references service_status,
    unique (facility, service, name),
    check ((in_today is null) = (marked_at is null))
);

grant select, update (in_today, marked_at, marked_by) on service_doctors to orocare_app;

alter table service_doctors enable row level security;
alter table service_doctors force row level security;
create policy owner_all on service_doctors to current_user using (true) with check (true);
create policy member_read on service_doctors for select to orocare_app using (is_active_member(facility));
create policy member_update on service_doctors for update to orocare_app
    using (is_active_member(facility))
    with check (is_active_member(facility) and (marked_by is null or marked_by = app_user_id()));
