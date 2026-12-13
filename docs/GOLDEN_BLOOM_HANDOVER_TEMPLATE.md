# The Golden Bloom Cebu — Client Handover & Admin Setup Template

Use this checklist to finish transferring the website and admin portal from the previous owner to **The Golden Bloom Cebu**.

---

## 1. Client Details Template (Fill In & Paste Into `apps/web/src/lib/property.ts`)

| Field | Placeholder Currently Set | New Value for The Golden Bloom |
|---|---|---|
| Display Name | `The Golden Bloom Cebu` | _(confirmed)_ |
| Short Name | `The Golden Bloom` | _(confirmed)_ |
| Tagline | `Stay · Relax · Feel at Home` | _(confirmed)_ |
| Phone Display | `+63 9XX XXX XXXX` | `_______________________` |
| Phone Href | `""` | `+639__________________` |
| Public Contact Email | `hello@thegoldenbloomcebu.com` | `_______________________` |
| Facebook Page URL | `""` | `https://www.facebook.com/...` |
| Messenger URL | `""` | `https://m.me/...` |
| Deposit Bank / E-Wallet | `Bank / E-Wallet` | `_______________________` |
| Deposit Account Name | `The Golden Bloom Cebu` | `_______________________` |
| Account Ending (Last 4) | `XXXX` | `______` |
| Deposit QR Ready | `false` _(hides old owner's QR)_ | `true` _(after replacing QR image)_ |

### Updating the Deposit QR Code
1. Replace `apps/web/src/assets/maribank-deposit-qr.png` with The Golden Bloom's official payment QR image (keep the same filename or update the import in `BookingModal.tsx` and `deposit/[token]/page.tsx`).
2. In `apps/web/src/lib/property.ts`, update `depositAccount.bankName`, `accountName`, `accountEnding`, and set `qrReady: true`.

---

## 2. Create the New Admin Account in Supabase

Admin authentication uses **Supabase Auth** paired with the `public.staff_users` table.

### Step A — Create the Auth User
1. Open your **Supabase Dashboard → Authentication → Users**.
2. Click **Add user → Create new user**.
3. Enter The Golden Bloom's admin email and a strong temporary password, and enable **Auto Confirm User**.
4. Copy the new user's **User UID** (UUID).

### Step B — Grant Admin Access (Run in Supabase SQL Editor)
Replace `PASTE_NEW_ADMIN_AUTH_UID_HERE` and `admin@thegoldenbloomcebu.com` with the real values:

```sql
-- 1. Grant active admin role to The Golden Bloom's new account
INSERT INTO public.staff_users (
  identity_provider_subject,
  email,
  role,
  status
)
VALUES (
  'PASTE_NEW_ADMIN_AUTH_UID_HERE',
  'admin@thegoldenbloomcebu.com',
  'admin',
  'active'
)
ON CONFLICT (email) DO UPDATE
SET
  identity_provider_subject = EXCLUDED.identity_provider_subject,
  role = 'admin',
  status = 'active',
  updated_at = now();
```

### Step C — Revoke Previous Owner's Admin Access (Recommended After Testing Login)
Test logging into `/admin/login` with the new admin account first. Once confirmed, disable the previous owner's account:

```sql
-- 2. Disable previous owner's staff access
UPDATE public.staff_users
SET status = 'disabled', updated_at = now()
WHERE email = 'merryshien.gepitulan@gmail.com';
```

*(You can also delete or ban the previous user in **Supabase Dashboard → Authentication → Users**.)*

### Step D — Verify Active Staff Accounts
```sql
SELECT id, email, role, status, last_login_at
FROM public.staff_users
ORDER BY created_at DESC;
```

---

## 3. Pre-Launch Checklist
- [ ] New admin can sign in at `/admin/login` and view Overview, Confirmed Stays, Operations & Finance, and Price Management
- [ ] Old owner's `staff_users` record disabled in Supabase
- [ ] Official phone, email, Facebook, and Messenger URLs filled in `apps/web/src/lib/property.ts`
- [ ] Official deposit QR image replaced and `depositAccount.qrReady` set to `true`
- [ ] Nightly rates and deposit amount reviewed in `/admin/prices`
- [ ] Redeployed on Vercel / hosting provider under the new client's domain (if changing domain)
