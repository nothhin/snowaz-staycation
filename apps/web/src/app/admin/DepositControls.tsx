"use client";

import { useActionState, useEffect, useState } from "react";
import {
  recordAndVerifyDeposit,
  settleDeposit,
  startDepositRequest,
  updateBookingRequestStatus,
  verifyDeposit,
  type DepositActionState,
} from "./actions";
import { confirmAction, showError, showSuccess } from "@/lib/sweetalert";

const initialState: DepositActionState = { status: "idle" };

export function DepositControls({
  bookingId,
  bookingStatus = "pending",
  depositStatus,
  canManage,
}: {
  bookingId: string;
  bookingStatus?: string;
  depositStatus: string;
  canManage: boolean;
}) {
  const [startState, startAction, startPending] = useActionState(startDepositRequest, initialState);
  const [verifyState, verifyAction, verifyPending] = useActionState(verifyDeposit, initialState);
  const [recordState, recordAction, recordPending] = useActionState(recordAndVerifyDeposit, initialState);
  const [settleState, settleAction, settlePending] = useActionState(settleDeposit, initialState);
  const [statusState, statusAction, statusPending] = useActionState(updateBookingRequestStatus, initialState);
  const [settleMode, setSettleMode] = useState<"full_refund" | "partial_withhold" | "forfeit">("full_refund");
  const [copied, setCopied] = useState(false);

  const result =
    [startState, verifyState, recordState, settleState, statusState].findLast(
      (item) => item.status !== "idle",
    ) ?? initialState;

  useEffect(() => {
    if (result.status === "success") {
      window.dispatchEvent(new Event("snowaz:admin-changed"));
      if (result.message) void showSuccess(result.message);
    } else if (result.status === "error" && result.message) {
      void showError(result.message);
    }
  }, [result.status, result.message, result.link]);

  const confirmStatusChange = async (
    event: React.FormEvent<HTMLFormElement>,
    kind: "decline" | "cancel",
  ) => {
    const form = event.currentTarget;
    if (form.dataset.confirmed === "true") {
      delete form.dataset.confirmed;
      return;
    }
    event.preventDefault();
    const confirmed = await confirmAction(
      kind === "decline" ? "Decline this request?" : "Cancel this booking?",
      kind === "decline"
        ? "The dates will reopen for other guests."
        : "The confirmed stay will be cancelled and its dates will reopen. If a deposit was verified, it will move to refund pending.",
      kind === "decline" ? "Decline request" : "Cancel booking",
    );
    if (confirmed) {
      form.dataset.confirmed = "true";
      form.requestSubmit();
    }
  };

  const confirmPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (form.dataset.confirmed === "true") {
      delete form.dataset.confirmed;
      return;
    }
    event.preventDefault();
    const confirmed = await confirmAction(
      "Confirm this security-deposit payment?",
      "Verify that the EXACT deposit amount, sender name, and transaction reference have cleared in your bank or e-wallet before confirming. This will lock the dates.",
      "Confirm payment",
    );
    if (confirmed) {
      form.dataset.confirmed = "true";
      form.requestSubmit();
    }
  };

  const confirmSettlement = async (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    if (form.dataset.confirmed === "true") {
      delete form.dataset.confirmed;
      return;
    }
    event.preventDefault();
    const label =
      settleMode === "full_refund"
        ? "Record full security deposit refund?"
        : settleMode === "partial_withhold"
          ? "Record partial deposit refund & withhold balance?"
          : "Forfeit the entire security deposit?";
    const confirmed = await confirmAction(
      label,
      "This updates the guest's deposit status and records the settlement in the ledger and audit log.",
      "Confirm settlement",
    );
    if (confirmed) {
      form.dataset.confirmed = "true";
      form.requestSubmit();
    }
  };

  if (!canManage) return <small>Manager verification required</small>;
  if (startState.status === "success" && startState.link) {
    return (
      <div className="deposit-admin-actions">
        <a href={startState.link} target="_blank" rel="noreferrer">
          Open guest deposit page
        </a>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(`${window.location.origin}${startState.link}`);
            setCopied(true);
            void showSuccess("Private guest link copied.");
          }}
        >
          {copied ? "Link copied" : "Copy guest link"}
        </button>
        <small>Send this private 7-day link to the guest. Generating a new link invalidates older ones.</small>
      </div>
    );
  }

  const active = !["cancelled", "declined"].includes(bookingStatus);

  return (
    <div className="deposit-admin-actions">
      {active && (depositStatus === "not_requested" || depositStatus === "awaiting_payment") ? (
        <form action={startAction}>
          <input type="hidden" name="bookingId" value={bookingId} />
          <button disabled={startPending}>
            {startPending
              ? "Preparing…"
              : depositStatus === "not_requested"
                ? "Prepare deposit link"
                : "Reissue 7-day guest link"}
          </button>
        </form>
      ) : null}

      {active && depositStatus === "awaiting_payment" ? (
        <form
          action={recordAction}
          className="deposit-record-form"
          onSubmit={(event) => {
            void confirmPayment(event);
          }}
        >
          <input type="hidden" name="bookingId" value={bookingId} />
          <small>For a receipt received through chat, verify the exact amount in your bank or e-wallet first.</small>
          <input name="senderName" placeholder="Sender/account name" required minLength={2} maxLength={120} />
          <input name="paymentReference" placeholder="Transaction reference" required minLength={6} maxLength={80} />
          <button disabled={recordPending}>{recordPending ? "Recording…" : "Record payment & confirm"}</button>
        </form>
      ) : null}

      {active && depositStatus === "submitted" ? (
        <form
          action={verifyAction}
          onSubmit={(event) => {
            void confirmPayment(event);
          }}
        >
          <input type="hidden" name="bookingId" value={bookingId} />
          <button disabled={verifyPending}>{verifyPending ? "Verifying…" : "Verify payment & confirm"}</button>
        </form>
      ) : null}

      {depositStatus === "verified" || depositStatus === "refund_pending" ? (
        <form
          action={settleAction}
          className="deposit-record-form"
          onSubmit={(event) => {
            void confirmSettlement(event);
          }}
        >
          <input type="hidden" name="bookingId" value={bookingId} />
          <select
            name="mode"
            value={settleMode}
            onChange={(event) =>
              setSettleMode(event.target.value as "full_refund" | "partial_withhold" | "forfeit")
            }
          >
            <option value="full_refund">Full deposit refund</option>
            <option value="partial_withhold">Partial refund (withhold damage/fee)</option>
            <option value="forfeit">Forfeit full deposit</option>
          </select>
          {settleMode === "partial_withhold" ? (
            <input
              name="refundAmountPhp"
              type="number"
              min={1}
              step="1"
              placeholder="Amount refunded to guest (PHP)"
              required
            />
          ) : null}
          {settleMode !== "forfeit" ? (
            <input
              name="refundReference"
              placeholder="Refund transfer reference"
              required
              minLength={6}
              maxLength={80}
            />
          ) : null}
          {settleMode !== "full_refund" ? (
            <input
              name="reason"
              placeholder="Reason for withholding / forfeiture"
              required
              minLength={3}
              maxLength={240}
            />
          ) : null}
          <button disabled={settlePending}>
            {settlePending
              ? "Saving…"
              : settleMode === "full_refund"
                ? "Mark fully refunded"
                : settleMode === "partial_withhold"
                  ? "Record partial refund"
                  : "Mark deposit forfeited"}
          </button>
        </form>
      ) : null}

      {bookingStatus === "pending" || bookingStatus === "contacted" ? (
        <form
          action={statusAction}
          onSubmit={(event) => {
            void confirmStatusChange(event, "decline");
          }}
        >
          <input type="hidden" name="bookingId" value={bookingId} />
          <input type="hidden" name="status" value="declined" />
          <button className="deposit-danger" disabled={statusPending}>
            Decline request
          </button>
        </form>
      ) : null}

      {bookingStatus === "confirmed" ? (
        <form
          action={statusAction}
          onSubmit={(event) => {
            void confirmStatusChange(event, "cancel");
          }}
        >
          <input type="hidden" name="bookingId" value={bookingId} />
          <input type="hidden" name="status" value="cancelled" />
          <button className="deposit-danger" disabled={statusPending}>
            {statusPending ? "Cancelling…" : "Cancel confirmed stay"}
          </button>
          <small>Use this if the payment is invalid or the confirmed stay must be cancelled.</small>
        </form>
      ) : null}
    </div>
  );
}
