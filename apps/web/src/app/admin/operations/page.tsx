import type { Metadata } from "next";
import Link from "next/link";
import { propertyProfile } from "@/lib/property";
import { requireStaff } from "@/lib/server/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "../AdminShell";
import {
  BookingOperations,
  DateBlocks,
  NotificationQueue,
  type DateBlock,
  type OpsBooking,
  type OpsNotification,
} from "./OperationsClient";
import { MonthlyRevenueReport } from "./MonthlyRevenueReport";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Operations & finance | The Golden Bloom Cebu",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type Operations = {
  bookings: OpsBooking[];
  blocks: DateBlock[];
  notifications: OpsNotification[];
};

export default async function OperationsPage() {
  const staff = await requireStaff(["manager", "admin"]);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("staff_get_snowaz_operations");
  if (error || !data) throw new Error("Operations data is unavailable.");
  const ops = data as Operations;
  const active = ops.bookings.filter(
    (item) => !["cancelled", "declined"].includes(item.bookingStatus),
  );
  const pendingCount = active.filter((item) => item.bookingStatus !== "confirmed").length;
  const total = active.reduce((sum, b) => sum + b.totalMinor, 0);
  const paid = active.reduce((sum, b) => sum + b.paidMinor, 0);
  const outstanding = active.reduce((sum, b) => sum + b.remainingMinor, 0);
  const money = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  });

  return (
    <AdminShell
      staff={staff}
      topbarLabel="Operations & finance"
      topbarTitle="Live booking controls"
      pendingCount={pendingCount}
    >
      <section className={styles.welcome}>
        <div>
          <h1>Operations &amp; finance</h1>
          <p>
            Edit stays, verify guests, record payments, block dates, and track follow-ups from one
            workspace.
          </p>
        </div>
        <div className={styles.liveBadge}>
          <strong>Connected everywhere</strong>
          <span>
            Saved changes update the dashboard, calendar, confirmed stays, and the guest’s private
            receipt.
          </span>
        </div>
      </section>

      <section className={styles.metricsGrid} aria-label="Financial summary">
        {[
          {
            label: "Active booking value",
            value: money.format(total / 100),
            note: `${active.length} active booking${active.length === 1 ? "" : "s"}`,
          },
          {
            label: "Payments received",
            value: money.format(paid / 100),
            note: "Verified ledger entries",
          },
          {
            label: "Outstanding",
            value: money.format(outstanding / 100),
            note: "Guest balances due",
          },
          {
            label: "Follow-ups",
            value: String(ops.notifications.filter((n) => n.status === "queued").length),
            note: "Queued notifications",
          },
        ].map((metric) => (
          <article key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.note}</small>
          </article>
        ))}
      </section>

      <MonthlyRevenueReport bookings={ops.bookings} />
      <BookingOperations bookings={ops.bookings} />

      <div className={styles.operationsLowerGrid}>
        <DateBlocks blocks={ops.blocks} />
        <NotificationQueue notifications={ops.notifications} />
      </div>

      <footer className={styles.operationsFooter}>
        <span>
          {propertyProfile.displayName} · {propertyProfile.timezone}
        </span>
        <Link href="/admin">Return to overview</Link>
      </footer>
    </AdminShell>
  );
}
