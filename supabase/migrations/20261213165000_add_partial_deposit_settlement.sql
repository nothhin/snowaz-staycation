-- Applied to live Supabase project rvkndjwcmfqldagmoljl as add_partial_deposit_settlement
-- Supports full refund, partial withholding (partially_withheld), and full forfeiture (forfeited)
-- with matching booking_payments ledger entries and complete audit_log metadata.

create or replace function public.staff_settle_snowaz_deposit(
  target_id uuid,
  refund_amount_minor bigint,
  refund_reference text default null,
  settlement_reason text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  deposit public.booking_requests%rowtype;
  actor uuid;
  clean_ref text := nullif(trim(coalesce(refund_reference, '')), '');
  clean_reason text := nullif(trim(coalesce(settlement_reason, '')), '');
  next_status public.deposit_status;
  withheld_minor bigint;
begin
  if private.snowaz_staff_role() not in ('manager', 'admin') then
    raise exception 'not authorized';
  end if;

  select * into deposit
  from public.booking_requests
  where id = target_id
    and deposit_status in ('verified', 'refund_pending')
  for update;

  if not found then
    return false;
  end if;

  if refund_amount_minor < 0 or refund_amount_minor > deposit.deposit_amount_minor then
    raise exception 'invalid refund amount';
  end if;

  if refund_amount_minor > 0 and (clean_ref is null or char_length(clean_ref) not between 6 and 80) then
    raise exception 'invalid refund reference';
  end if;

  withheld_minor := deposit.deposit_amount_minor - refund_amount_minor;

  if refund_amount_minor = deposit.deposit_amount_minor then
    next_status := 'refunded';
  elsif refund_amount_minor = 0 then
    next_status := 'forfeited';
  else
    next_status := 'partially_withheld';
  end if;

  update public.booking_requests
  set deposit_status = next_status,
      deposit_refund_reference = coalesce(clean_ref, deposit_refund_reference),
      deposit_refunded_at = case when refund_amount_minor > 0 then now() else deposit_refunded_at end,
      deposit_token_expires_at = now() + interval '30 days',
      updated_at = now()
  where id = target_id;

  if refund_amount_minor > 0 then
    insert into public.booking_payments(
      booking_request_id, direction, category, amount_minor,
      payment_method, payment_reference, recorded_by
    )
    values (
      target_id, 'refund', 'refund', refund_amount_minor,
      'bank_transfer', clean_ref, auth.uid()
    )
    on conflict do nothing;
  end if;

  select id into actor
  from public.staff_users
  where identity_provider_subject = (select auth.uid())::text
  limit 1;

  insert into public.audit_log(actor_id, actor_type, action, entity_type, entity_id, request_id, redacted_metadata)
  values (
    coalesce(actor, auth.uid()),
    'staff',
    case
      when next_status = 'refunded' then 'booking.deposit_refunded'
      when next_status = 'forfeited' then 'booking.deposit_forfeited'
      else 'booking.deposit_partially_withheld'
    end,
    'booking_request',
    target_id,
    gen_random_uuid(),
    jsonb_build_object(
      'depositAmountMinor', deposit.deposit_amount_minor,
      'refundedMinor', refund_amount_minor,
      'withheldMinor', withheld_minor,
      'reason', coalesce(clean_reason, 'Standard checkout settlement')
    )
  );

  return true;
end;
$$;
