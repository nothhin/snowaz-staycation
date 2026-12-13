-- Allow Whole 2-Bedroom Unit (both_bedrooms) for 1 to 6 guests
-- Rate: ₱2,500/night for 1–5 pax, +₱300/night for the 6th pax (max 6 pax)

alter table public.booking_requests
  drop constraint if exists booking_requests_bedroom_capacity_valid;

alter table public.booking_requests
  add constraint booking_requests_bedroom_capacity_valid
  check (
    price_version is null
    or (bedroom_choice = 'both_bedrooms' and guest_count between 1 and 6)
    or (bedroom_choice = 'bedroom_1' and guest_count between 1 and 2)
    or (bedroom_choice = 'bedroom_2' and guest_count between 2 and 3)
  ) not valid;

create or replace function public.submit_snowaz_priced_booking_request(
  request_idempotency uuid,
  guest_name text,
  guest_email text,
  guest_phone text,
  arrival date,
  departure date,
  guests integer,
  bedroom_selection text,
  requests text,
  contact_method text,
  consent_version text,
  token_hash text,
  parking_selection text,
  excess_hours integer,
  expected_version bigint,
  quoted_total_minor bigint
)
returns table(booking_id uuid, booking_reference text, deposit_expires_at timestamp with time zone)
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
  expiry timestamptz := now() + interval '24 hours';
  nights integer;
  base_rate bigint;
  extra_count integer;
  extra_rate bigint;
  extra_charge bigint;
  parking_rate bigint;
  parking_charge bigint;
  late_rate bigint;
  excess_charge bigint;
  deposit_rate bigint;
  booking_total bigint;
  current_version bigint;
begin
  if request_idempotency is null
    or char_length(trim(guest_name)) not between 2 and 120
    or char_length(trim(guest_phone)) not between 7 and 30
    or char_length(trim(coalesce(guest_email, ''))) > 254
    or (trim(coalesce(guest_email, '')) <> '' and position('@' in guest_email) < 2)
    or contact_method not in ('whatsapp', 'messenger', 'phone', 'email')
    or guests not between 1 and 6
    or parking_selection not in ('none', 'car', 'motorcycle')
    or excess_hours not between 0 and 3
    or not ((bedroom_selection = 'both_bedrooms' and guests between 1 and 6)
      or (bedroom_selection = 'bedroom_1' and guests between 1 and 2)
      or (bedroom_selection = 'bedroom_2' and guests between 2 and 3))
    or departure <= arrival or arrival < current_date or departure > current_date + 366
    or consent_version <> 'booking-request-v2' or char_length(token_hash) <> 64
    or char_length(coalesce(requests, '')) > 1000 or quoted_total_minor is null
  then raise exception 'invalid booking request'; end if;

  select version into current_version from public.snowaz_price_revision where singleton for share;
  if current_version is distinct from expected_version then raise exception 'stale price revision'; end if;

  if exists (
    select 1 from public.snowaz_calendar_ranges r
    where r.check_in < departure and r.check_out > arrival
      and not (r.source_kind = 'booking_request' and r.source_id = coalesce(
        (select id from public.booking_requests where idempotency_key = request_idempotency),
        '00000000-0000-0000-0000-000000000000'::uuid))
  ) then raise exception 'dates unavailable'; end if;

  if excess_hours > 0 and exists(select 1 from public.snowaz_calendar_ranges r where r.check_in = departure) then
    raise exception 'late checkout unavailable on turnover date';
  end if;

  nights := departure - arrival;
  select amount_minor into base_rate from public.snowaz_price_settings where price_key =
    case bedroom_selection
      when 'bedroom_1' then 'bedroom_1_nightly_rate'
      when 'bedroom_2' then 'bedroom_2_nightly_rate'
      else 'both_bedrooms_nightly_rate'
    end;
  select amount_minor into extra_rate from public.snowaz_price_settings where price_key = 'additional_guest_nightly_rate';
  select amount_minor into parking_rate from public.snowaz_price_settings where price_key =
    case parking_selection when 'car' then 'car_parking_nightly_rate' else 'motorcycle_parking_nightly_rate' end;
  select amount_minor into late_rate from public.snowaz_price_settings where price_key = 'late_checkout_hourly_rate';
  select amount_minor into deposit_rate from public.snowaz_price_settings where price_key = 'refundable_security_deposit';

  extra_count := case
    when bedroom_selection = 'bedroom_2' then greatest(guests - 2, 0)
    when bedroom_selection = 'both_bedrooms' then greatest(guests - 5, 0)
    else 0
  end;
  extra_charge := extra_count * extra_rate * nights;
  if parking_selection = 'none' then parking_rate := 0; end if;
  parking_charge := parking_rate * nights;
  excess_charge := excess_hours * late_rate;
  booking_total := base_rate * nights + extra_charge + parking_charge + excess_charge;
  if booking_total <> quoted_total_minor then raise exception 'stale price total'; end if;

  insert into public.booking_requests(
    idempotency_key, full_name, normalized_email, phone, preferred_contact, check_in, check_out,
    guest_count, bedroom_choice, stay_nights, base_nightly_rate_minor, additional_guest_count,
    additional_guest_charge_minor, additional_guest_nightly_rate_minor, parking_type,
    parking_nightly_rate_minor, parking_charge_minor, excess_checkout_hours, excess_checkout_charge_minor,
    late_checkout_hourly_rate_minor, price_version, total_minor, special_requests, status, source, consent_version,
    deposit_status, deposit_amount_minor, deposit_token_hash, deposit_token_expires_at
  )
  values (
    request_idempotency, trim(guest_name), lower(trim(coalesce(guest_email, ''))), trim(guest_phone), contact_method,
    arrival, departure, guests, bedroom_selection, nights, base_rate, extra_count, extra_charge, extra_rate,
    parking_selection, parking_rate, parking_charge, excess_hours, excess_charge, late_rate, current_version,
    booking_total, nullif(trim(coalesce(requests, '')), ''), 'pending', 'golden_bloom_web', consent_version,
    'awaiting_payment', deposit_rate, token_hash, expiry
  )
  on conflict(idempotency_key) do update set
    deposit_token_hash = case when public.booking_requests.deposit_status = 'awaiting_payment' then excluded.deposit_token_hash else public.booking_requests.deposit_token_hash end,
    deposit_token_expires_at = case when public.booking_requests.deposit_status = 'awaiting_payment' then excluded.deposit_token_expires_at else public.booking_requests.deposit_token_expires_at end,
    updated_at = now()
  returning id into target_id;

  return query select target_id, 'BLOOM-' || upper(substr(replace(target_id::text, '-', ''), 1, 8)), expiry;
end;
$$;

create or replace function public.update_snowaz_priced_pending_booking(
  token_hash text,
  guests integer,
  bedroom_selection text,
  parking_selection text,
  excess_hours integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  booking public.booking_requests%rowtype;
  base_rate bigint;
  extra_rate bigint;
  extra_count integer;
  parking_rate bigint;
  late_rate bigint;
  nights integer;
  current_version bigint;
begin
  if guests not between 1 and 6
    or parking_selection not in ('none', 'car', 'motorcycle')
    or excess_hours not between 0 and 3
    or not ((bedroom_selection = 'both_bedrooms' and guests between 1 and 6)
      or (bedroom_selection = 'bedroom_1' and guests between 1 and 2)
      or (bedroom_selection = 'bedroom_2' and guests between 2 and 3))
  then raise exception 'invalid booking change'; end if;

  select * into booking from public.booking_requests where deposit_token_hash = token_hash for update;
  if not found or booking.status not in ('pending', 'contacted')
    or booking.deposit_status <> 'awaiting_payment' or booking.deposit_token_expires_at <= now()
  then return false; end if;

  if guests = booking.guest_count and bedroom_selection = booking.bedroom_choice
    and parking_selection = booking.parking_type and excess_hours = booking.excess_checkout_hours
  then return true; end if;

  if excess_hours > 0 and exists(select 1 from public.snowaz_calendar_ranges r where r.check_in = booking.check_out) then
    raise exception 'late checkout unavailable on turnover date';
  end if;

  select version into current_version from public.snowaz_price_revision where singleton for share;
  select amount_minor into base_rate from public.snowaz_price_settings where price_key =
    case bedroom_selection
      when 'bedroom_1' then 'bedroom_1_nightly_rate'
      when 'bedroom_2' then 'bedroom_2_nightly_rate'
      else 'both_bedrooms_nightly_rate'
    end;
  select amount_minor into extra_rate from public.snowaz_price_settings where price_key = 'additional_guest_nightly_rate';
  select amount_minor into late_rate from public.snowaz_price_settings where price_key = 'late_checkout_hourly_rate';
  select amount_minor into parking_rate from public.snowaz_price_settings where price_key =
    case parking_selection when 'car' then 'car_parking_nightly_rate' else 'motorcycle_parking_nightly_rate' end;
  if parking_selection = 'none' then parking_rate := 0; end if;

  nights := booking.stay_nights;
  extra_count := case
    when bedroom_selection = 'bedroom_2' then greatest(guests - 2, 0)
    when bedroom_selection = 'both_bedrooms' then greatest(guests - 5, 0)
    else 0
  end;

  update public.booking_requests
  set guest_count = guests,
      bedroom_choice = bedroom_selection,
      base_nightly_rate_minor = base_rate,
      additional_guest_count = extra_count,
      additional_guest_nightly_rate_minor = extra_rate,
      additional_guest_charge_minor = extra_count * extra_rate * nights,
      parking_type = parking_selection,
      parking_nightly_rate_minor = parking_rate,
      parking_charge_minor = parking_rate * nights,
      excess_checkout_hours = excess_hours,
      late_checkout_hourly_rate_minor = late_rate,
      excess_checkout_charge_minor = excess_hours * late_rate,
      total_minor = base_rate * nights + extra_count * extra_rate * nights + parking_rate * nights + excess_hours * late_rate,
      price_version = current_version,
      updated_at = now()
  where id = booking.id;

  return true;
end;
$$;
