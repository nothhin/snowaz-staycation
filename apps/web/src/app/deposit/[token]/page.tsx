import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  hashDepositToken,
  isValidDepositToken,
} from "@/lib/server/deposit-token";
import { createPublicSupabaseClient } from "@/lib/supabase/public-server";
import { propertyProfile } from "@/lib/property";
import qrImage from "@/assets/golden-bloom-deposit-qr.jpg";
import { MessengerReceiptLink } from "../../MessengerReceiptLink";
import { ForgetBookingIfMatches, RememberBooking } from "../../BookingMemory";
import { BookingReferenceCard } from "../../BookingReferenceCard";
import { formatStayDate, formatStayRange } from "@/lib/date-format";
import { submitDepositReference } from "./actions";
import styles from "./deposit.module.css";
import BookingPriceReceipt from "../../BookingPriceReceipt";
import { LiveRouteRefresh } from "../../LiveRouteRefresh";
import { GuestCountEditor } from "./GuestCountEditor";
import { DeviceStatusAlerts } from "./DeviceStatusAlerts";

export const metadata: Metadata = {
  title: "Booking security deposit | The Golden Bloom Cebu",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export default async function DepositPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{
    submitted?: string;
    error?: string;
    reference?: string;
  }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  if (!isValidDepositToken(token)) return <InvalidDepositLink token={token} />;
  const supabase = createPublicSupabaseClient();
  if (!supabase) throw new Error("Deposit service is unavailable.");
  const { data, error } = await supabase.rpc("get_snowaz_priced_deposit_request", {
    token_hash: hashDepositToken(token),
  });
  if (error) throw new Error("Deposit service is unavailable.");
  const row = Array.isArray(data) ? data[0] : null;
  const request = row
    ? {
        fullName: row.full_name as string,
        checkIn: row.check_in as string,
        checkOut: row.check_out as string,
        guestCount: row.guest_count as number,
        bedroomChoice: row.bedroom_choice as string,
        parkingType: row.parking_type as "none" | "car" | "motorcycle",
        excessCheckoutHours: Number(row.excess_checkout_hours ?? 0),
        excessCheckoutChargeMinor: Number(row.excess_checkout_charge_minor ?? 0),
        depositStatus: row.deposit_status as string,
        depositAmountMinor: Number(row.deposit_amount_minor),
        snapshot: {
          stayNights: Number(row.stay_nights), baseNightlyRateMinor: Number(row.base_nightly_rate_minor),
          additionalGuestCount: Number(row.additional_guest_count), additionalGuestChargeMinor: Number(row.additional_guest_charge_minor),
          parkingNightlyRateMinor: Number(row.parking_nightly_rate_minor), parkingChargeMinor: Number(row.parking_charge_minor),
          excessCheckoutChargeMinor: Number(row.excess_checkout_charge_minor), totalMinor: Number(row.total_minor),
          depositAmountMinor: Number(row.deposit_amount_minor),
        },
        depositTokenExpiresAt: row.deposit_token_expires_at
          ? new Date(row.deposit_token_expires_at as string)
          : null,
      }
    : null;
  if (
    !request ||
    !request.depositTokenExpiresAt ||
    request.depositTokenExpiresAt <= new Date()
  )
    return <InvalidDepositLink token={token} />;
  const finished = [
    "submitted",
    "verified",
    "refund_pending",
    "refunded",
    "partially_withheld",
    "forfeited",
  ].includes(request.depositStatus);
  const bookingReference = /^(BLOOM|SNOWAZ)-[A-Z0-9]{8}$/.test(query.reference ?? "")
    ? query.reference
    : undefined;
  return (
    <main className={styles.shell}>
      <LiveRouteRefresh />
      <header>
        <Link href="/">{propertyProfile.displayName}</Link>
        <span>Live private booking status</span>
      </header>
      <article className={styles.card}>
        <RememberBooking
          booking={{
            url: `/deposit/${token}${bookingReference ? `?reference=${bookingReference}` : ""}`,
            reference: bookingReference,
            checkIn: request.checkIn,
            checkOut: request.checkOut,
          }}
        />
        <p className={styles.eyebrow}>Approved booking request</p>
        <h1>
          {finished
            ? request.depositStatus === "refunded"
              ? "Security deposit refunded."
              : "Payment details received."
            : "Secure your stay."}
        </h1>
        {bookingReference ? (
          <BookingReferenceCard reference={bookingReference} />
        ) : null}
        <div className={styles.booking}>
          <strong>{request.fullName}</strong>
          <span>
            {formatStayRange(request.checkIn, request.checkOut)} ·{" "}
            {request.guestCount} guest{request.guestCount === 1 ? "" : "s"}
          </span>
        </div>
        <DeviceStatusAlerts status={request.depositStatus} />
        {!finished ? <GuestCountEditor
          token={token} checkIn={request.checkIn} checkOut={request.checkOut}
          initialGuests={request.guestCount} initialBedroom={request.bedroomChoice}
          initialParking={request.parkingType} initialExcessCheckoutHours={request.excessCheckoutHours}
          snapshot={request.snapshot}
        /> : (
          <BookingPriceReceipt
            checkIn={request.checkIn}
            checkOut={request.checkOut}
            guests={request.guestCount}
            bedroomChoice={request.bedroomChoice as "bedroom_1" | "bedroom_2" | "both_bedrooms"}
            parkingType={request.parkingType}
            excessCheckoutHours={request.excessCheckoutHours}
            snapshot={request.snapshot}
          />
        )}
        {finished ? (
          <section className={styles.complete}>
            <span aria-hidden="true">✓</span>
            <h2>
              {request.depositStatus === "verified"
                ? "Security deposit verified—your booking is confirmed."
                : request.depositStatus === "refund_pending"
                  ? "Your cancellation is recorded and the refund is being processed."
                  : request.depositStatus === "refunded"
                    ? "Your refund has been recorded."
                    : `${propertyProfile.shortName} is verifying your transfer.`}
            </h2>
            <p>
              Keep your bank receipt. {propertyProfile.shortName} will contact you directly if any
              additional information is needed.
            </p>
          </section>
        ) : (
          <>
            <section className={styles.instructions}>
              <h2>
                Pay {php.format(request.depositAmountMinor / 100)} security deposit
              </h2>
              {propertyProfile.depositAccount.qrReady ? (
                <ol>
                  <li>Open your bank or e-wallet and scan the {propertyProfile.depositAccount.bankName} QR.</li>
                  <li>
                    Confirm the recipient is{" "}
                    <strong>{propertyProfile.depositAccount.accountName}</strong>
                    {propertyProfile.depositAccount.accountEnding ? (
                      <>
                        , {propertyProfile.depositAccount.bankName} account ending in{" "}
                        <strong>{propertyProfile.depositAccount.accountEnding}</strong>
                      </>
                    ) : (
                      <> via {propertyProfile.depositAccount.bankName}</>
                    )}
                    .
                  </li>
                  <li>
                    Enter exactly <strong>{php.format(request.depositAmountMinor / 100)}</strong> and complete the
                    transfer.
                  </li>
                  <li>
                    Return here and submit the sender name and transaction
                    reference.
                  </li>
                </ol>
              ) : (
                <p>
                  Our official payment QR code is currently being updated for {propertyProfile.displayName}. Please contact the host directly to confirm the deposit account before transferring{" "}
                  <strong>{php.format(request.depositAmountMinor / 100)}</strong>.
                </p>
              )}
              <p>
                Never share your PIN, OTP, password, or full banking credentials
                with {propertyProfile.shortName}.
              </p>
            </section>
            {propertyProfile.depositAccount.qrReady ? (
              <div className={styles.qr}>
                <Image
                  src={qrImage}
                  alt={`${propertyProfile.depositAccount.bankName} QR for ${propertyProfile.depositAccount.accountName}`}
                  priority
                  sizes="(max-width: 520px) 86vw, 420px"
                />
                <a
                  className={styles.downloadQr}
                  href={qrImage.src}
                  download="The-Golden-Bloom-InstaPay-QR.jpg"
                >
                  Download QR code
                </a>
              </div>
            ) : null}
            <section className={styles.proofOptions}>
              <p className={styles.eyebrow}>Choose how to send proof</p>
              <div className={styles.proofGrid}>
                <article>
                  <span>Option 1</span>
                  <h2>Enter the transfer details</h2>
                  <p>
                    Use the secure form below if you have the sender name and
                    transaction reference.
                  </p>
                </article>
                <article>
                  <span>Option 2</span>
                  <h2>Send the receipt in Messenger</h2>
                  <p>
                    Use the prepared message, then attach a clear screenshot of
                    your successful receipt.
                  </p>
                  <MessengerReceiptLink
                    className={styles.messengerAction}
                    message={`Hello ${propertyProfile.shortName}! I am ${request.fullName}. I paid the ${php.format(request.depositAmountMinor / 100)} refundable security deposit for my stay on ${formatStayDate(request.checkIn)} to ${formatStayDate(request.checkOut)}. I am attaching my payment receipt for verification.`}
                  />
                </article>
              </div>
            </section>
            <form action={submitDepositReference} className={styles.form}>
              <input type="hidden" name="token" value={token} />
              <p className={styles.formTitle}>Submit sender and reference</p>
              <label>
                <span>Sender/account name</span>
                <input
                  name="senderName"
                  autoComplete="name"
                  required
                  maxLength={120}
                />
              </label>
              <label>
                <span>Transaction reference number</span>
                <input name="reference" required minLength={6} maxLength={80} />
              </label>
              <label className={styles.check}>
                <input
                  name="confirmedAmount"
                  type="checkbox"
                  value={String(request.depositAmountMinor)}
                  required
                />
                <span>
                  I sent exactly {php.format(request.depositAmountMinor / 100)} and understand that {propertyProfile.shortName} will verify
                  it before confirming the reservation.
                </span>
              </label>
              {query.error ? (
                <p className={styles.error} role="alert">
                  {query.error === "invalid"
                    ? "Enter the sender name (2+ characters) and a valid transaction reference (at least 6 characters)."
                    : query.error === "invalid-amount"
                      ? "The required deposit amount changed. Refresh this page to review the updated amount and submit again."
                      : `We could not save that reference—the 24-hour hold may have expired or this transaction reference was already used. Contact ${propertyProfile.shortName} for help.`}
                </p>
              ) : null}
              <button type="submit">Submit payment reference</button>
            </form>
          </>
        )}
        <footer id="cancellation-help">
          <p>
            This private link becomes read-only after payment and expires 30
            days after checkout or a completed refund. Save your booking
            reference for future status checks.
          </p>
          <MessengerReceiptLink
            className={styles.messengerAction}
            label="Request cancellation or refund in Messenger"
            message={`Hello ${propertyProfile.shortName}! I am ${request.fullName}. I would like help cancelling my stay on ${formatStayDate(request.checkIn)} to ${formatStayDate(request.checkOut)}${request.depositStatus === "verified" || request.depositStatus === "refund_pending" ? ` and requesting the return of my ${php.format(request.depositAmountMinor / 100)} security deposit` : ""}. Please confirm the next steps.`}
          />
          <div className={styles.helpActions}>
            {propertyProfile.messengerUrl ? (
              <a
                href={propertyProfile.messengerUrl}
                target="_blank"
                rel="noreferrer"
              >
                Need help? Open Messenger
              </a>
            ) : null}
            {propertyProfile.phoneHref ? (
              <a href={`tel:${propertyProfile.phoneHref}`}>
                Call {propertyProfile.phoneDisplay}
              </a>
            ) : (
              <a href={`mailto:${propertyProfile.email}`}>
                Email {propertyProfile.email}
              </a>
            )}
          </div>
        </footer>
      </article>
    </main>
  );
}

function InvalidDepositLink({ token }: { token: string }) {
  return (
    <main className={styles.shell}>
      <article className={styles.card}>
        <ForgetBookingIfMatches url={`/deposit/${token}`} />
        <p className={styles.eyebrow}>Private link unavailable</p>
        <h1>This private link has expired.</h1>
        <p>
          This device no longer has an active private status link. Contact
          {" "}{propertyProfile.shortName} before sending money or starting another request.
        </p>
        <Link className={styles.helpLink} href="/booking-status">
          Check booking status
        </Link>
      </article>
    </main>
  );
}
