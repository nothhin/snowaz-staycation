"use client";

import { useMemo, useState } from "react";
import type { OpsBooking } from "./OperationsClient";
import styles from "../admin.module.css";

const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

function daysInMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

function nightsBetween(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

function csvEscape(value: string | number | null | undefined) {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

export function MonthlyRevenueReport({ bookings }: { bookings: OpsBooking[] }) {
  const months = useMemo(() => {
    const set = new Set<string>();
    const now = new Date();
    set.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
    for (const b of bookings) {
      if (b.checkIn && b.checkIn.length >= 7) set.add(b.checkIn.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [bookings]);

  const [selectedMonth, setSelectedMonth] = useState<string>(months[0] ?? "all");

  const filtered = useMemo(() => {
    const active = bookings.filter((b) => !["cancelled", "declined"].includes(b.bookingStatus));
    if (selectedMonth === "all") return active;
    return active.filter((b) => b.checkIn.startsWith(selectedMonth));
  }, [bookings, selectedMonth]);

  const confirmed = filtered.filter((b) => b.bookingStatus === "confirmed");
  const bookedNights = confirmed.reduce((sum, b) => sum + nightsBetween(b.checkIn, b.checkOut), 0);
  const occupancyPct =
    selectedMonth === "all"
      ? null
      : Math.min(100, Math.round((bookedNights / daysInMonth(selectedMonth)) * 100));
  const collectedMinor = filtered.reduce((sum, b) => sum + b.paidMinor, 0);
  const outstandingMinor = filtered.reduce((sum, b) => sum + b.remainingMinor, 0);

  function downloadCsv() {
    const headers = [
      "Reference",
      "Guest Name",
      "Phone",
      "Check-In",
      "Check-Out",
      "Nights",
      "Guests",
      "Bedroom",
      "Booking Status",
      "Stay Status",
      "Total (PHP)",
      "Paid (PHP)",
      "Remaining (PHP)",
    ];
    const rows = filtered.map((b) =>
      [
        b.reference,
        b.fullName,
        b.phone,
        b.checkIn,
        b.checkOut,
        nightsBetween(b.checkIn, b.checkOut),
        b.guestCount,
        b.bedroomChoice,
        b.bookingStatus,
        b.stayStatus,
        (b.totalMinor / 100).toFixed(2),
        (b.paidMinor / 100).toFixed(2),
        (b.remainingMinor / 100).toFixed(2),
      ]
        .map(csvEscape)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `the-golden-bloom-bookings-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className={styles.panel} aria-label="Monthly revenue and occupancy report">
      <div className={styles.panelHeading}>
        <div>
          <h2>Monthly report &amp; CSV export</h2>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <select
            aria-label="Filter report month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            style={{
              minHeight: "38px",
              padding: "0 12px",
              borderRadius: "8px",
              border: "1px solid #d5cab9",
              background: "#fffdfa",
              fontSize: "13px",
            }}
          >
            <option value="all">All time</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={downloadCsv}
            style={{
              minHeight: "38px",
              padding: "0 16px",
              border: 0,
              borderRadius: "8px",
              background: "#8b642c",
              color: "#fffdfa",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      <div className={styles.metricsGrid} style={{ marginBottom: 0 }}>
        <article>
          <span>Confirmed stays</span>
          <strong>{confirmed.length}</strong>
          <small>{bookedNights} booked night{bookedNights === 1 ? "" : "s"}</small>
        </article>
        <article>
          <span>Occupancy</span>
          <strong>{occupancyPct !== null ? `${occupancyPct}%` : "—"}</strong>
          <small>{selectedMonth === "all" ? "Pick a month to view %" : `Based on ${daysInMonth(selectedMonth)} days`}</small>
        </article>
        <article>
          <span>Collected</span>
          <strong>{php.format(collectedMinor / 100)}</strong>
          <small>Recorded ledger payments</small>
        </article>
        <article>
          <span>Outstanding</span>
          <strong>{php.format(outstandingMinor / 100)}</strong>
          <small>Remaining balances due</small>
        </article>
      </div>
    </section>
  );
}
