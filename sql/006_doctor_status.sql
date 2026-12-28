-- A doctor can also be on a break, and staff can add a short note such as "Available until 3:00 PM".
-- Patients can now see each doctor's name, specialty, status and note. This replaces what 004 says about names.

alter table service_doctors
    add column on_break boolean not null default false,
    add column note text not null default '' check (char_length(note) <= 60),
    add constraint break_means_in check (not on_break or coalesce(in_today, false));
grant update (on_break, note) on service_doctors to orocare_app;

-- The only way to read doctors without signing in. No ids, and nothing about who marked them.
-- A facility that does not take part shows nothing.
create function public_doctors() returns table (
    facility text, service text, name text, specialty text, in_today boolean, on_break boolean,
    note text, marked_at timestamptz, is_sample boolean
)
language sql stable security definer set search_path = '' as $$
    select d.facility, d.service::text, d.name, d.specialty, d.in_today, d.on_break, d.note, d.marked_at, d.is_sample
    from public.service_doctors d join public.facilities f on f.code = d.facility
    where f.takes_part
    order by d.place, d.name
$$;
revoke execute on function public_doctors() from public;
grant execute on function public_doctors() to orocare_app;
