-- Who may do what. The API connects as orocare_app, which owns nothing.
-- The database itself refuses a change to another facility, even if the API has a bug.

do $$
begin
    -- Its password and permission to log in are set outside these files, because they are secrets
    if not exists (select from pg_roles where rolname = 'orocare_app') then
        create role orocare_app nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
    end if;
end $$;

revoke all on schema public from public;
grant usage on schema public to orocare_app;

-- The signed-in person. The API sets this at the start of each transaction.
create function app_user_id() returns uuid
language sql stable set search_path = '' as
$$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

-- "security definer" functions run with the owner's rights, so each one answers a single narrow question.

create function is_active_member(p_facility text) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select from public.staff_members
        where user_id = public.app_user_id() and facility = p_facility and active
    )
$$;

create function is_active_manager(p_facility text) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select from public.staff_members
        where user_id = public.app_user_id() and facility = p_facility and active and role = 'manager'
    )
$$;

create function is_any_manager() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select from public.staff_members
        where user_id = public.app_user_id() and active and role = 'manager'
    )
$$;

-- True for people at the signed-in person's own facilities, including disabled ones, so history can show names
create function works_with_me(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select from public.staff_members mine
        join public.staff_members theirs on theirs.facility = mine.facility
        where mine.user_id = public.app_user_id() and mine.active and theirs.user_id = p_user_id
    )
$$;

-- Used before anyone is signed in
create function find_login(p_email text) returns table (id uuid, password_hash text)
language sql stable security definer set search_path = '' as $$
    select u.id, u.password_hash from public.staff_users u where lower(u.email) = lower(p_email)
$$;

create function find_session(p_token_hash text, p_now timestamptz) returns uuid
language sql stable security definer set search_path = '' as $$
    select user_id from public.staff_sessions where token_hash = p_token_hash and expires_at > p_now
$$;

revoke execute on all functions in schema public from public;
grant execute on all functions in schema public to orocare_app;

-- Anything not granted here is refused. change_log has no update or delete, so history cannot be rewritten.
grant select on facilities, crowd_ranges, facility_crowd_ranges, service_status, facility_details, change_log,
    staff_members to orocare_app;
grant update (today_state, today_at, crowd, crowd_at, waiting, cutoff, version, is_sample, updated_at, updated_by)
    on service_status to orocare_app;
grant update (doctor_in, note, version, is_sample, updated_at, updated_by) on facility_details to orocare_app;
grant insert (user_id, facility, service, at, before_values, after_values) on change_log to orocare_app;
grant insert, update (active) on staff_members to orocare_app;
grant select (id, email, name, created_at), insert, update (password_hash) on staff_users to orocare_app;
grant select, insert, delete on staff_sessions to orocare_app;

do $$
declare
    name text;
begin
    foreach name in array array['facilities', 'crowd_ranges', 'facility_crowd_ranges', 'service_status',
        'facility_details', 'change_log', 'staff_users', 'staff_members', 'staff_sessions'] loop
        execute format('alter table %I enable row level security', name);
        execute format('alter table %I force row level security', name);
        -- "force" also applies to the owner, who still needs to run migrations and the functions above
        execute format('create policy owner_all on %I to current_user using (true) with check (true)', name);
    end loop;
end $$;

create policy app_read on facilities for select to orocare_app using (true);
create policy app_read on crowd_ranges for select to orocare_app using (true);
create policy app_read on facility_crowd_ranges for select to orocare_app using (true);

create policy app_read on service_status for select to orocare_app using (true);
create policy member_update on service_status for update to orocare_app
    using (is_active_member(facility))
    with check (is_active_member(facility) and updated_by = app_user_id());

create policy app_read on facility_details for select to orocare_app using (true);
create policy member_update on facility_details for update to orocare_app
    using (is_active_member(facility))
    with check (is_active_member(facility) and updated_by = app_user_id());

create policy member_read on change_log for select to orocare_app using (is_active_member(facility));
create policy member_add on change_log for insert to orocare_app
    with check (is_active_member(facility) and user_id = app_user_id());

create policy read_people on staff_users for select to orocare_app
    using (id = app_user_id() or works_with_me(id));
create policy manager_add on staff_users for insert to orocare_app with check (is_any_manager());
create policy own_password on staff_users for update to orocare_app
    using (id = app_user_id()) with check (id = app_user_id());

create policy read_members on staff_members for select to orocare_app
    using (user_id = app_user_id() or is_active_manager(facility));
create policy manager_add on staff_members for insert to orocare_app
    with check (is_active_manager(facility) and role = 'staff' and user_id <> app_user_id() and added_by = app_user_id());
create policy manager_update on staff_members for update to orocare_app
    using (is_active_manager(facility) and role = 'staff' and user_id <> app_user_id())
    with check (is_active_manager(facility) and role = 'staff' and user_id <> app_user_id());

create policy own_sessions on staff_sessions to orocare_app
    using (user_id = app_user_id()) with check (user_id = app_user_id());
