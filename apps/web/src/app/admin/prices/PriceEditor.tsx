"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { formatPhpMinor, type PriceKey } from "@casa-marga/shared/pricing";
import { confirmAction, showError, showSuccess } from "@/lib/sweetalert";
import { updatePrice, type PriceActionState } from "./actions";
import styles from "../admin.module.css";

export type PriceRow = {
  key: PriceKey;
  amount_minor: number;
  version: number;
  updated_at: string;
  updated_by_email?: string | null;
};

const positiveRequiredKeys = new Set<PriceKey>([
  "refundable_security_deposit",
  "bedroom_1_nightly_rate",
  "bedroom_2_nightly_rate",
  "both_bedrooms_nightly_rate",
]);

const descriptors: Record<PriceKey, [string, string, string]> = {
  bedroom_1_nightly_rate: ["Bedroom 1 (legacy)", "Unused — whole 2BR unit only", "per night"],
  bedroom_2_nightly_rate: ["Bedroom 2 (legacy)", "Unused — whole 2BR unit only", "per night"],
  both_bedrooms_nightly_rate: ["Whole 2-Bedroom Unit", "Up to 5 guests included", "per night"],
  additional_guest_nightly_rate: [
    "Excess guest (6th pax)",
    "Only 1 excess guest allowed (max 6 total)",
    "per night",
  ],
  car_parking_nightly_rate: ["Car parking", "Optional overnight parking", "per night"],
  motorcycle_parking_nightly_rate: ["Motorcycle parking", "Optional overnight parking", "per night"],
  early_checkin_hourly_rate: ["Early check-in", "Subject to availability", "per hour"],
  late_checkout_hourly_rate: [
    "Late checkout",
    "Up to three hours, subject to availability",
    "per hour",
  ],
  refundable_security_deposit: [
    "Refundable security deposit",
    "Held separately from accommodation",
    "per booking",
  ],
  no_smoking_penalty: ["No-smoking penalty", "House-rule penalty", "per violation"],
};

function PriceCard({ row, editable }: { row: PriceRow; editable: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState((row.amount_minor / 100).toFixed(2));
  const [state, action, pending] = useActionState(updatePrice, {
    status: "idle",
    message: "",
  } satisfies PriceActionState);

  useEffect(() => {
    if (state.status === "success") {
      void showSuccess(state.message);
      router.refresh();
    }
    if (state.status === "error") {
      void showError(state.message);
    }
  }, [state, router]);

  const [name, description, unit] = descriptors[row.key];
  const minPhp = positiveRequiredKeys.has(row.key) ? 1 : 0;
  const parsedMinor = Number.isFinite(Number(amount)) ? Math.round(Number(amount) * 100) : NaN;
  const unchanged = Number.isFinite(parsedMinor) && parsedMinor === row.amount_minor;

  return (
    <article className={styles.priceManageCard}>
      <div>
        <small>{unit} · PHP</small>
        <h2>{name}</h2>
        <p>{description}</p>
      </div>
      <strong>{formatPhpMinor(row.amount_minor)}</strong>
      <small>
        Updated {new Date(row.updated_at).toLocaleString("en-PH")}
        {row.updated_by_email ? ` · ${row.updated_by_email}` : ""}
      </small>
      {editable && !editing ? (
        <button
          type="button"
          onClick={() => {
            setAmount((row.amount_minor / 100).toFixed(2));
            setEditing(true);
          }}
        >
          Edit price
        </button>
      ) : null}
      {editing ? (
        <form
          action={action}
          onSubmit={async (event) => {
            const form = event.currentTarget;
            if (form.dataset.confirmed === "yes") {
              delete form.dataset.confirmed;
              return;
            }
            event.preventDefault();
            if (unchanged) {
              void showError("Enter a different price before saving.");
              return;
            }
            const confirmed = await confirmAction(
              `Change ${name}?`,
              `${formatPhpMinor(row.amount_minor)} → ${formatPhpMinor(parsedMinor)}. This applies to new bookings only.`,
              "Save new price",
            );
            if (confirmed) {
              form.dataset.confirmed = "yes";
              form.requestSubmit();
            }
          }}
        >
          <input type="hidden" name="key" value={row.key} />
          <input type="hidden" name="version" value={row.version} />
          <label>
            New price (PHP)
            <input
              name="amount"
              type="number"
              min={minPhp}
              max="999999.99"
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <p>
            Preview:{" "}
            {Number.isFinite(parsedMinor) ? formatPhpMinor(parsedMinor) : "Enter an amount"} {unit}
          </p>
          <label>
            Reason (optional)
            <input name="note" maxLength={300} placeholder="Reason for this change" />
          </label>
          <div>
            <button type="button" disabled={pending} onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="submit" disabled={pending || amount.trim() === "" || unchanged}>
              {pending ? "Saving…" : "Review and save"}
            </button>
          </div>
        </form>
      ) : null}
    </article>
  );
}

export function PriceEditor({ rows, editable }: { rows: PriceRow[]; editable: boolean }) {
  const activeRows = rows.filter(
    (row) => row.key !== "bedroom_1_nightly_rate" && row.key !== "bedroom_2_nightly_rate",
  );
  return (
    <div className={styles.priceManageGrid}>
      {activeRows.map((row) => (
        <PriceCard key={`${row.key}-${row.version}-${row.amount_minor}`} row={row} editable={editable} />
      ))}
    </div>
  );
}
