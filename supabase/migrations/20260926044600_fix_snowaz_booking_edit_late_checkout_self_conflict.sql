-- An edited booking must not collide with its own prior calendar row while
-- checking the late-checkout turnover date.
create or replace function private.reject_snowaz_blocked_dates()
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
    exists (
      select 1 from public.snowaz_calendar_ranges r
      where r.check_in = new.check_out
        and not (r.source_kind = 'booking_request' and r.source_id = new.id)
    )
    or exists (
      select 1 from public.property_date_blocks x
      where x.status = 'active' and x.check_in = new.check_out
    )
  ) then
    raise exception 'late checkout unavailable on turnover date' using errcode = '23P01';
  end if;

  return new;
end;
$$;

revoke all on function private.reject_snowaz_blocked_dates() from public, anon, authenticated;
