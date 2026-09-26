-- Keep every source of SnowAZ availability (public, staff, and legacy
-- reservations) in one conflict-safe calendar, and serialize date blocks with
-- the same write lock so a block cannot race a booking.

alter table public.snowaz_calendar_ranges
  add constraint snowaz_calendar_ranges_no_overlapping_dates
  exclude using gist (daterange(check_in, check_out, '[)') with &&);

create or replace function private.reject_snowaz_blocked_dates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Shared transaction lock for booking requests, legacy reservations, and
  -- manual date blocks. The exclusion constraint below is the final guard for
  -- overlapping stays; this lock also covers blocks and late-checkout days.
  perform pg_catalog.pg_advisory_xact_lock(1829172026, 260926);

  if tg_op = 'DELETE' then
    return old;
  end if;

  if new.source not in ('snowaz_guest_web', 'guest_web', 'staff_manual')
    or new.status::text not in ('pending', 'contacted', 'confirmed') then
    return new;
  end if;

  if exists (
    select 1 from public.property_date_blocks x
    where x.status = 'active'
      and x.check_in < new.check_out
      and x.check_out > new.check_in
  ) then
    raise exception 'dates unavailable' using errcode = '23P01';
  end if;

  if exists (
    select 1 from public.snowaz_calendar_ranges r
    where r.check_in < new.check_out
      and r.check_out > new.check_in
      and not (r.source_kind = 'booking_request' and r.source_id = new.id)
  ) then
    raise exception 'dates unavailable' using errcode = '23P01';
  end if;

  if exists (
    select 1 from public.booking_requests b
    where b.id <> new.id
      and b.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
      and b.status::text in ('pending', 'contacted', 'confirmed')
      and b.excess_checkout_hours > 0
      and b.check_out = new.check_in
  ) then
    raise exception 'dates unavailable: prior booking has late checkout' using errcode = '23P01';
  end if;

  if coalesce(new.excess_checkout_hours, 0) > 0 and (
    exists (select 1 from public.snowaz_calendar_ranges r where r.check_in = new.check_out)
    or exists (select 1 from public.property_date_blocks x where x.status = 'active' and x.check_in = new.check_out)
  ) then
    raise exception 'late checkout unavailable on turnover date' using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function private.reject_snowaz_blocked_dates() from public, anon, authenticated;
drop trigger if exists booking_requests_reject_property_blocks on public.booking_requests;
create trigger booking_requests_reject_property_blocks
before insert or update of check_in, check_out, excess_checkout_hours, status, source
on public.booking_requests
for each row execute function private.reject_snowaz_blocked_dates();

drop trigger if exists booking_requests_calendar_lock_delete on public.booking_requests;
create trigger booking_requests_calendar_lock_delete
before delete on public.booking_requests
for each row execute function private.reject_snowaz_blocked_dates();

create or replace function private.guard_snowaz_calendar_range_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_excess_hours integer := 0;
begin
  perform pg_catalog.pg_advisory_xact_lock(1829172026, 260926);

  if exists (
    select 1 from public.property_date_blocks x
    where x.status = 'active'
      and x.check_in < new.check_out
      and x.check_out > new.check_in
  ) then
    raise exception 'dates unavailable' using errcode = '23P01';
  end if;

  if exists (
    select 1 from public.snowaz_calendar_ranges r
    where r.check_in < new.check_out
      and r.check_out > new.check_in
      and (r.source_kind, r.source_id) <> (new.source_kind, new.source_id)
  ) then
    raise exception 'dates unavailable' using errcode = '23P01';
  end if;

  if new.source_kind = 'booking_request' then
    select coalesce(b.excess_checkout_hours, 0) into request_excess_hours
    from public.booking_requests b
    where b.id = new.source_id
      and b.status::text in ('pending', 'contacted', 'confirmed');
  end if;

  if exists (
    select 1
    from public.booking_requests b
    where b.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
      and b.status::text in ('pending', 'contacted', 'confirmed')
      and b.excess_checkout_hours > 0
      and b.check_out = new.check_in
      and not (new.source_kind = 'booking_request' and b.id = new.source_id)
  ) then
    raise exception 'dates unavailable: prior booking has late checkout' using errcode = '23P01';
  end if;

  if request_excess_hours > 0 and (
    exists (select 1 from public.snowaz_calendar_ranges r where r.check_in = new.check_out
      and (r.source_kind, r.source_id) <> (new.source_kind, new.source_id))
    or exists (select 1 from public.property_date_blocks x where x.status = 'active' and x.check_in = new.check_out)
  ) then
    raise exception 'late checkout unavailable on turnover date' using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_snowaz_calendar_range_write() from public, anon, authenticated;
drop trigger if exists snowaz_calendar_ranges_guard_write on public.snowaz_calendar_ranges;
create trigger snowaz_calendar_ranges_guard_write
before insert or update on public.snowaz_calendar_ranges
for each row execute function private.guard_snowaz_calendar_range_write();

create or replace function private.reject_snowaz_date_block_conflicts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(1829172026, 260926);

  if tg_op = 'DELETE' then
    return old;
  end if;

  if new.status = 'active' and (
    exists (
      select 1 from public.snowaz_calendar_ranges r
      where r.check_in < new.check_out and r.check_out > new.check_in
    )
    or exists (
      select 1 from public.booking_requests b
      where b.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
        and b.status::text in ('pending', 'contacted', 'confirmed')
        and b.excess_checkout_hours > 0
        and b.check_out = new.check_in
    )
  ) then
    raise exception 'date block conflicts with a booking or late checkout' using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function private.reject_snowaz_date_block_conflicts() from public, anon, authenticated;
drop trigger if exists property_date_blocks_reject_booking_conflicts on public.property_date_blocks;
create trigger property_date_blocks_reject_booking_conflicts
before insert or update or delete on public.property_date_blocks
for each row execute function private.reject_snowaz_date_block_conflicts();

create or replace function private.sync_snowaz_booking_calendar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
begin
  target_id := case when tg_op = 'DELETE' then old.id else new.id end;
  delete from public.snowaz_calendar_ranges
  where source_kind = 'booking_request' and source_id = target_id;

  if tg_op <> 'DELETE'
    and new.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
    and new.status::text in ('pending', 'contacted', 'confirmed') then
    insert into public.snowaz_calendar_ranges(source_kind, source_id, check_in, check_out, display_status)
    values (
      'booking_request', new.id, new.check_in, new.check_out,
      case when new.status::text = 'confirmed' then 'booked' else 'pending' end
    );
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function private.sync_snowaz_booking_calendar() from public, anon, authenticated;

create or replace function private.sync_snowaz_reservation_calendar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(1829172026, 260926);
  target_id := case when tg_op = 'DELETE' then old.id else new.id end;
  delete from public.snowaz_calendar_ranges
  where source_kind = 'reservation' and source_id = target_id;

  if tg_op <> 'DELETE'
    and new.status in ('confirmed', 'checked_in')
    and exists (
      select 1 from public.rooms r
      join public.room_types rt on rt.id = r.room_type_id
      where r.id = new.room_id and rt.slug = 'snowaz-condo-stay'
    ) then
    insert into public.snowaz_calendar_ranges(source_kind, source_id, check_in, check_out, display_status)
    values ('reservation', new.id, new.check_in, new.check_out, 'booked');
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function private.sync_snowaz_reservation_calendar() from public, anon, authenticated;

-- Repair existing rows in case any active manual booking predates this fix.
delete from public.snowaz_calendar_ranges r
where r.source_kind = 'booking_request'
  and not exists (
    select 1 from public.booking_requests b
    where b.id = r.source_id
      and b.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
      and b.status::text in ('pending', 'contacted', 'confirmed')
  );

insert into public.snowaz_calendar_ranges(source_kind, source_id, check_in, check_out, display_status)
select 'booking_request', b.id, b.check_in, b.check_out,
  case when b.status::text = 'confirmed' then 'booked' else 'pending' end
from public.booking_requests b
where b.source in ('snowaz_guest_web', 'guest_web', 'staff_manual')
  and b.status::text in ('pending', 'contacted', 'confirmed')
on conflict (source_kind, source_id) do update
set check_in = excluded.check_in,
    check_out = excluded.check_out,
    display_status = excluded.display_status;
