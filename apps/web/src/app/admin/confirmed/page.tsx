import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/server/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "../AdminShell";
import { ConfirmedBookingsPanel } from "../ConfirmedBookingsPanel";
import type { AdminEnquiry } from "../BookingRequestsPanel";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Confirmed bookings | The Golden Bloom Cebu",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ConfirmedBookingsPage() {
  const staff = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_snowaz_admin_dashboard");
  if (error || !data) throw new Error("Confirmed bookings are unavailable.");
  const enquiries = (data as { enquiries: AdminEnquiry[] }).enquiries;
  const pendingCount = enquiries.filter(
    (item) => !["cancelled", "declined", "confirmed"].includes(item.status),
  ).length;
  const canManage = ["admin", "manager"].includes(staff.role);

  return (
    <AdminShell
      staff={staff}
      topbarLabel="Confirmed stays"
      topbarTitle="Verified guest bookings"
      pendingCount={pendingCount}
    >
      <section className={styles.welcome}>
        <div>
          <h1>Confirmed bookings</h1>
          <p>Bookings move here automatically after the security deposit is verified.</p>
        </div>
        <Link className={styles.adminBackLink} href="/admin">
          ← Back to dashboard
        </Link>
      </section>
      <ConfirmedBookingsPanel bookings={enquiries} canManage={canManage} />
    </AdminShell>
  );
}
