import type { Metadata } from "next";
import Link from "next/link";
import { propertyProfile } from "@/lib/property";
import { requireStaff } from "@/lib/server/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getActivePricing } from "@/lib/server/pricing";
import { getLivePropertySettings } from "@/lib/server/property-settings";
import { formatPhpMinor } from "@casa-marga/shared/pricing";
import { AdminShell } from "./AdminShell";
import { AdminFlashAlert } from "./AdminFlashAlert";
import { AdminCalendar } from "./AdminCalendar";
import { ManualBookingForm } from "./ManualBookingForm";
import { PropertySettingsEditor } from "./PropertySettingsEditor";
import {
  BookingRequestsPanel,
  type AdminEnquiry,
} from "./BookingRequestsPanel";
import styles from "./admin.module.css";

export const metadata: Metadata = {
  title: "Property admin | The Golden Bloom Cebu",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type DashboardData = { enquiries: AdminEnquiry[] };

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const staff = await requireStaff();
  const [{ prices }, liveSettings] = await Promise.all([
    getActivePricing(),
    getLivePropertySettings(),
  ]);
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_snowaz_admin_dashboard");
  if (error || !data) throw new Error("Admin data is unavailable.");
  const { enquiries } = data as DashboardData;
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: propertyProfile.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const active = enquiries.filter(
    (item) => !["cancelled", "declined"].includes(item.status),
  );
  const confirmed = active.filter((item) => item.status === "confirmed");
  const requests = active.filter((item) => item.status !== "confirmed");
  const arrivals = confirmed.filter((item) => item.checkIn === today).length;
  const staying = confirmed.filter(
    (item) => item.checkIn <= today && item.checkOut > today,
  ).length;
  const canManage = ["admin", "manager"].includes(staff.role);
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: propertyProfile.timezone,
  }).format(now);
  const fullDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: propertyProfile.timezone,
  }).format(now);

  return (
    <AdminShell
      staff={staff}
      topbarLabel={weekday}
      topbarTitle={fullDate}
      pendingCount={requests.length}
    >
      <AdminFlashAlert saved={params.saved} error={params.error} />

      <section id="overview" className={styles.welcome}>
        <div>
          <h1>{propertyProfile.shortName} operations</h1>
          <p>One condo, one live calendar, and one clear guest workflow.</p>
        </div>
        <div className={styles.liveBadge}>
          <strong>System online</strong>
          <span>
            Changes from guests and staff sync automatically without reloading.
          </span>
        </div>
      </section>

      <nav className={styles.quickActionsBar} aria-label="Quick host actions">
        <a href="#booking-requests">
          <strong>Booking requests</strong>
          <span>{requests.length} awaiting action</span>
        </a>
        <Link href="/admin/confirmed">
          <strong>Confirmed stays</strong>
          <span>{confirmed.length} verified</span>
        </Link>
        <a href="#calendar">
          <strong>Stay calendar</strong>
          <span>Check or block dates</span>
        </a>
        <Link href="/admin/operations">
          <strong>Operations &amp; finance</strong>
          <span>Ledger &amp; date blocks</span>
        </Link>
        {staff.role === "admin" ? (
          <Link href="/admin/prices">
            <strong>Price management</strong>
            <span>Update live rates</span>
          </Link>
        ) : null}
      </nav>

      <section className={styles.metricsGrid} aria-label="Property summary">
        {[
          {
            label: "Booking requests",
            value: requests.length,
            note: "Awaiting admin action",
          },
          {
            label: "Confirmed stays",
            value: confirmed.length,
            note: "Verified bookings",
          },
          {
            label: "Arrivals today",
            value: arrivals,
            note: "Confirmed arrivals",
          },
          {
            label: "Currently staying",
            value: staying,
            note: "Guests in the condo",
          },
        ].map((metric) => (
          <article key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.note}</small>
          </article>
        ))}
      </section>

      <BookingRequestsPanel enquiries={enquiries} canManage={canManage} />
      {canManage ? <ManualBookingForm /> : null}
      <AdminCalendar bookings={enquiries} />

      <section
        id="guest-rules"
        className={styles.adminSectionGrid}
        aria-label="Operating rules"
      >
        <article className={styles.compactPanel}>
          <h2>1BR or 2BR pricing</h2>
          <p>
            Bedroom 1 starts at {formatPhpMinor(prices.bedroom_1_nightly_rate)}/night,
            Bedroom 2 at {formatPhpMinor(prices.bedroom_2_nightly_rate)}/night, and both bedrooms at{" "}
            {formatPhpMinor(prices.both_bedrooms_nightly_rate)}/night for 4–5 guests, plus{" "}
            {formatPhpMinor(prices.additional_guest_nightly_rate)} for the sixth guest/night.
          </p>
          <span>Maximum 6 guests</span>
        </article>
        <article className={styles.compactPanel}>
          <h2>{formatPhpMinor(prices.refundable_security_deposit)} refundable security deposit</h2>
          <p>
            Verify every transfer in the property’s official bank or e-wallet account before
            confirming. The security deposit is separate from the accommodation total.
          </p>
          <span>Manual transfer verification</span>
        </article>
        <article className={styles.compactPanel}>
          <h2>Quiet hours: 11 PM–7 AM</h2>
          <p>
            Commercial photography is allowed. No smoking inside—the stated penalty is{" "}
            {formatPhpMinor(prices.no_smoking_penalty)}. At checkout, gather towels, discard trash,
            turn things off, return the keys, and lock up.
          </p>
          <span>Rules must be acknowledged</span>
        </article>
      </section>

      <section id="settings" className={styles.compactPanel}>
        <h2>{propertyProfile.displayName} — Contact &amp; Deposit Settings</h2>
        <p>{propertyProfile.address}</p>
        <span>Single-condo mode · {propertyProfile.timezone}</span>
        <PropertySettingsEditor settings={liveSettings} editable={staff.role === "admin"} />
      </section>
    </AdminShell>
  );
}
