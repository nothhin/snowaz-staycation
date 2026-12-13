"use client";

import { type FormEvent, useActionState, useEffect, useState } from "react";
import { recordRemainingBalance, type BalanceActionState } from "./actions";
import { confirmAction, showError, showSuccess } from "@/lib/sweetalert";
import styles from "./admin.module.css";

const initialState: BalanceActionState = { status: "idle" };
const php = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export function BalanceControls({
  bookingId,
  remainingBalanceMinor,
  canManage,
}: {
  bookingId: string;
  remainingBalanceMinor: number;
  canManage: boolean;
}) {
  if (remainingBalanceMinor <= 0) {
    return <p className={styles.balancePaid}>Fully paid · Remaining balance ₱0</p>;
  }
  if (!canManage) {
    return <p className={styles.balanceDue}>Balance recording requires manager access.</p>;
  }
  return (
    <BalanceControlsForm
      key={`${bookingId}-${remainingBalanceMinor}`}
      bookingId={bookingId}
      remainingBalanceMinor={remainingBalanceMinor}
    />
  );
}

function BalanceControlsForm({
  bookingId,
  remainingBalanceMinor,
}: {
  bookingId: string;
  remainingBalanceMinor: number;
}) {
  const [state, action, pending] = useActionState(recordRemainingBalance, initialState);
  const [method, setMethod] = useState("cash");
  const maxPhp = Math.round(remainingBalanceMinor / 100);
  const [amountPhp, setAmountPhp] = useState(maxPhp);
  const [cashTendered, setCashTendered] = useState(maxPhp);

  useEffect(() => {
    if (state.status === "success") {
      window.dispatchEvent(new Event("snowaz:admin-changed"));
      void showSuccess(state.message ?? "Payment recorded.");
    }
    if (state.status === "error") {
      void showError(state.message ?? "Payment could not be recorded.");
    }
  }, [state]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    if (form.dataset.confirmed === "true") {
      delete form.dataset.confirmed;
      return;
    }
    event.preventDefault();
    const isFull = Math.round(amountPhp * 100) >= remainingBalanceMinor;
    const confirmed = await confirmAction(
      isFull ? "Record full remaining balance?" : `Record partial payment of ${php.format(amountPhp)}?`,
      `This will record ${php.format(amountPhp)} via ${method.replace("_", " ")} on the guest's ledger.`,
      "Record payment",
    );
    if (!confirmed) return;
    form.dataset.confirmed = "true";
    form.requestSubmit();
  }

  const amountMinor = Math.min(Math.max(Math.round(amountPhp * 100), 100), remainingBalanceMinor);
  const changeMinor = Math.max(Math.round(cashTendered * 100) - amountMinor, 0);
  const isFullPayment = amountMinor >= remainingBalanceMinor;

  return (
    <form action={action} className={styles.balanceForm} onSubmit={(e) => { void handleSubmit(e); }}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="remainingBalanceMinor" value={remainingBalanceMinor} />
      <p className={styles.balanceDue}>
        Amount due: <strong>{php.format(remainingBalanceMinor / 100)}</strong>
      </p>
      <label>
        <span>Payment amount (PHP)</span>
        <input
          name="paymentAmount"
          type="number"
          min={1}
          max={maxPhp}
          step="1"
          value={amountPhp}
          onChange={(event) => {
            const next = Number(event.target.value);
            setAmountPhp(next);
            if (method === "cash" && cashTendered < next) setCashTendered(next);
          }}
          required
        />
      </label>
      <label>
        <span>Payment method</span>
        <select
          name="paymentMethod"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          required
        >
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="e_wallet">E-wallet</option>
        </select>
      </label>
      {method === "cash" ? (
        <>
          <label>
            <span>Cash given by guest</span>
            <input
              name="cashTendered"
              type="number"
              min={amountPhp}
              step="1"
              value={cashTendered}
              onChange={(event) => setCashTendered(Number(event.target.value))}
              required
            />
          </label>
          <p className={styles.cashChange}>
            Change to return: <strong>{php.format(changeMinor / 100)}</strong>
          </p>
        </>
      ) : (
        <label>
          <span>Receipt/reference</span>
          <input
            name="paymentReference"
            required
            minLength={3}
            maxLength={80}
            placeholder="Transaction reference"
          />
        </label>
      )}
      <button disabled={pending}>
        {pending
          ? "Recording…"
          : isFullPayment
            ? "Record full remaining balance"
            : `Record ${php.format(amountMinor / 100)} partial payment`}
      </button>
    </form>
  );
}
