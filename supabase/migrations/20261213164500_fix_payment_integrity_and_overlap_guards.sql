-- Applied to live Supabase project rvkndjwcmfqldagmoljl as fix_payment_integrity_and_overlap_guards
-- Fixes:
-- 1. booking_requests_balance_payment_valid allows balance_paid_minor <= total_minor (separate refundable deposit)
-- 2. Duplicate deposit_reference rejection in submit_snowaz_deposit_reference & staff_record_and_verify_snowaz_deposit
-- 3. Overlap guard against confirmed bookings and active property_date_blocks in deposit verification RPCs
-- 4. staff_refund_snowaz_deposit writes a matching refund row to booking_payments & logs actual deposit_amount_minor
-- 5. staff_record_snowaz_payment excludes refund rows from due calculation & logs staff_users.id consistently

alter table public.booking_requests
  drop constraint if exists booking_requests_balance_payment_valid;

alter table public.booking_requests
  add constraint booking_requests_balance_payment_valid
  check (
    balance_paid_minor >= 0
    and balance_paid_minor <= total_minor
    and (
      (balance_paid_minor = 0 and balance_payment_method is null and balance_payment_reference is null and balance_paid_at is null)
      or
      (balance_paid_minor > 0 and balance_payment_method is not null and balance_payment_reference is not null and balance_paid_at is not null)
    )
  );
