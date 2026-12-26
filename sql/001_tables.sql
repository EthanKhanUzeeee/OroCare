-- The tables. No patient data, no locations and no IP addresses are stored anywhere.

create domain service_code as text
    check (value in ('consultation', 'prenatal', 'vaccination', 'dental', 'refill', 'lab', 'medcert'));

create domain crowd_level as text
    check (value in ('Not Busy', 'Busy', 'Very Busy', 'Unknown'));

create table facilities (
    code text primary key,
    kind text not null check (kind in ('health_center', 'hospital')),
    takes_part boolean not null default true
);

-- How many people waiting makes a service Busy or Very Busy
create table crowd_ranges (
    kind text not null check (kind in ('health_center', 'hospital')),
    service service_code not null,
    busy_from integer not null,
    very_busy_from integer not null,
    primary key (kind, service),
    check (0 < busy_from and busy_from < very_busy_from)
);

-- A facility's own numbers, set during its first pilot week. These win over crowd_ranges.
create table facility_crowd_ranges (
    facility text not null references facilities,
    service service_code not null,
    busy_from integer not null,
    very_busy_from integer not null,
    primary key (facility, service),
    check (0 < busy_from and busy_from < very_busy_from)
);

create table staff_users (
    id uuid primary key default gen_random_uuid(),
    email text not null,
    name text not null check (char_length(name) between 1 and 80),
    password_hash text not null,
    created_at timestamptz not null default now()
);
create unique index staff_users_email on staff_users (lower(email));

create table staff_members (
    user_id uuid not null references staff_users,
    facility text not null references facilities,
    role text not null check (role in ('manager', 'staff')),
    active boolean not null default true,
    added_by uuid references staff_users,
    created_at timestamptz not null default now(),
    primary key (user_id, facility)
);
create unique index one_active_manager on staff_members (facility) where role = 'manager' and active;

-- Only a hash of the sign-in token is kept, so a copy of this table cannot be used to sign in
create table staff_sessions (
    token_hash text primary key,
    user_id uuid not null references staff_users,
    created_at timestamptz not null,
    expires_at timestamptz not null
);
create index staff_sessions_user on staff_sessions (user_id);

-- One row per service a facility offers. The rows themselves are added in 003.
create table service_status (
    facility text not null references facilities,
    service service_code not null,
    today_state text check (today_state in ('confirmed', 'unavailable')),
    today_at timestamptz,
    crowd crowd_level not null default 'Unknown',
    crowd_at timestamptz,
    waiting integer check (waiting between 0 and 999),
    cutoff text check (cutoff ~ '^(1[0-2]|[1-9]):[0-5][0-9] (AM|PM)$'),
    version integer not null default 1,
    is_sample boolean not null default false,
    updated_at timestamptz,
    updated_by uuid references staff_users,
    primary key (facility, service),
    check ((today_state is null) = (today_at is null)),
    check ((crowd = 'Unknown') = (crowd_at is null)),
    check (crowd = 'Unknown' or today_state = 'confirmed' and today_state is not null),
    check (waiting is null or crowd <> 'Unknown')
);

create table facility_details (
    facility text primary key references facilities,
    doctor_in boolean,
    note text not null default '' check (char_length(note) <= 200),
    version integer not null default 1,
    is_sample boolean not null default false,
    updated_at timestamptz,
    updated_by uuid references staff_users
);

-- Who changed what, and when. Also the history shown at a shift handoff.
-- service is empty when the doctor status or note was changed.
create table change_log (
    id bigint generated always as identity primary key,
    user_id uuid not null references staff_users,
    facility text not null references facilities,
    service service_code,
    at timestamptz not null,
    before_values jsonb not null,
    after_values jsonb not null
);
create index change_log_newest on change_log (facility, service, at desc, id desc);
