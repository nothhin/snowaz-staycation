"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import type { LivePropertySettings } from "@/lib/server/property-settings";
import { showError, showSuccess } from "@/lib/sweetalert";
import { updatePropertySettings, type OperationActionState } from "./actions";
import styles from "./admin.module.css";

const initial: OperationActionState = { status: "idle" };

export function PropertySettingsEditor({
  settings,
  editable,
}: {
  settings: LivePropertySettings;
  editable: boolean;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(updatePropertySettings, initial);

  useEffect(() => {
    if (state.status === "success") {
      void showSuccess(state.message ?? "Property settings saved.");
      router.refresh();
    }
    if (state.status === "error") {
      void showError(state.message ?? "Property settings could not be saved.");
    }
  }, [state, router]);

  if (!editable) {
    return (
      <p style={{ color: "#746a61", fontSize: "13px" }}>
        Admin access is required to edit public contact and payment settings.
      </p>
    );
  }

  return (
    <form action={action} className={styles.operationsForm} style={{ marginTop: "14px" }}>
      <div className={styles.operationsFieldGrid}>
        <label>
          <span>Phone display</span>
          <input
            name="phoneDisplay"
            defaultValue={settings.phoneDisplay}
            placeholder="+63 9XX XXX XXXX"
            maxLength={40}
          />
        </label>
        <label>
          <span>Phone dial link (digits + country code)</span>
          <input
            name="phoneHref"
            defaultValue={settings.phoneHref}
            placeholder="+639171234567"
            maxLength={30}
          />
        </label>
        <label>
          <span>Public contact email</span>
          <input
            name="email"
            type="email"
            defaultValue={settings.email}
            placeholder="thegoldenbloomcebu@gmail.com"
            maxLength={254}
          />
        </label>
        <label>
          <span>Facebook Page URL</span>
          <input
            name="facebookUrl"
            type="url"
            defaultValue={settings.facebookUrl}
            placeholder="https://www.facebook.com/..."
            maxLength={300}
          />
        </label>
        <label>
          <span>Messenger URL</span>
          <input
            name="messengerUrl"
            type="url"
            defaultValue={settings.messengerUrl}
            placeholder="https://m.me/..."
            maxLength={300}
          />
        </label>
        <label>
          <span>Deposit Bank / E-Wallet</span>
          <input
            name="depositBankName"
            defaultValue={settings.depositBankName}
            placeholder="GCash / BDO / Maya / MariBank"
            maxLength={80}
          />
        </label>
        <label>
          <span>Deposit Account Name</span>
          <input
            name="depositAccountName"
            defaultValue={settings.depositAccountName}
            placeholder="The Golden Bloom Cebu"
            maxLength={120}
          />
        </label>
        <label>
          <span>Account Ending (Last 4)</span>
          <input
            name="depositAccountEnding"
            defaultValue={settings.depositAccountEnding}
            placeholder="1234"
            maxLength={12}
          />
        </label>
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px" }}>
        <input
          type="checkbox"
          name="depositQrReady"
          defaultChecked={settings.depositQrReady}
          style={{ width: "auto" }}
        />
        <span style={{ fontSize: "13px", textTransform: "none", letterSpacing: 0 }}>
          Show deposit QR image to guests (enable only after replacing the QR image file)
        </span>
      </label>
      <button disabled={pending}>{pending ? "Saving…" : "Save property settings"}</button>
    </form>
  );
}
