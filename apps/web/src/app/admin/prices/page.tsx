import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/server/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "../AdminShell";
import { PriceEditor, type PriceRow } from "./PriceEditor";
import { formatPhpMinor, type PriceKey } from "@casa-marga/shared/pricing";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Price management | The Golden Bloom Cebu",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type HistoryRow = {
  key: PriceKey;
  old_amount_minor: number;
  new_amount_minor: number;
  changed_at: string;
  changed_by_email?: string | null;
  note?: string | null;
};

export default async function PriceManagementPage() {
  const staff = await requireStaff(["admin"]);
  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("staff_get_snowaz_price_management");
  if (error || !data) throw new Error("Price management is unavailable.");
  const payload = data as { prices: PriceRow[]; history: HistoryRow[] };

  return (
    <AdminShell
      staff={staff}
      topbarLabel="Property admin"
      topbarTitle="Price management"
    >
      <section className={styles.welcome}>
        <div>
          <h1>Price management</h1>
          <p>
            Changes apply to new bookings immediately. Existing confirmed booking prices stay as
            agreed.
          </p>
        </div>
        <Link className={styles.adminBackLink} href="/admin">
          ← Back to dashboard
        </Link>
      </section>

      <PriceEditor rows={payload.prices} editable={staff.role === "admin"} />

      <section className={styles.priceManageHistory}>
        <h2>Price history</h2>
        {payload.history.length === 0 ? (
          <p>No rate changes have been recorded yet.</p>
        ) : (
          <div>
            {payload.history.map((item, index) => (
              <article key={`${item.key}-${item.changed_at}-${index}`}>
                <strong>{item.key.replaceAll("_", " ")}</strong>
                <span>
                  {formatPhpMinor(item.old_amount_minor)} → {formatPhpMinor(item.new_amount_minor)}
                </span>
                <small>
                  {new Date(item.changed_at).toLocaleString("en-PH")}
                  {item.changed_by_email ? ` · ${item.changed_by_email}` : ""}
                  {item.note ? ` · ${item.note}` : ""}
                </small>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
