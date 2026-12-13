"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { priceKeys, type PriceKey } from "@casa-marga/shared/pricing";
import { requireStaff } from "@/lib/server/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PriceActionState = { status: "idle" | "success" | "error"; message: string };

const positiveRequiredKeys = new Set<string>([
  "refundable_security_deposit",
  "bedroom_1_nightly_rate",
  "bedroom_2_nightly_rate",
  "both_bedrooms_nightly_rate",
]);

export async function updatePrice(
  _previous: PriceActionState,
  formData: FormData,
): Promise<PriceActionState> {
  await requireStaff(["admin"]);
  const key = String(formData.get("key") ?? "");
  const raw = String(formData.get("amount") ?? "").trim().replaceAll(",", "");
  const expectedVersion = Number(formData.get("version"));
  const note = String(formData.get("note") ?? "").trim();

  const numericValue = Number(raw);
  if (
    !(priceKeys as readonly string[]).includes(key) ||
    raw === "" ||
    !Number.isFinite(numericValue) ||
    numericValue < 0 ||
    numericValue > 999999.99 ||
    !/^\d+(?:\.\d{1,2})?$/.test(raw) ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 1 ||
    note.length > 300
  ) {
    console.warn("Price update rejected: invalid input", { key });
    return {
      status: "error",
      message: "Enter a valid PHP amount (0–999,999.99), then try again.",
    };
  }

  const amountMinor = Math.round(numericValue * 100);
  if (positiveRequiredKeys.has(key) && amountMinor <= 0) {
    return {
      status: "error",
      message: "Nightly room rates and the refundable security deposit must be greater than ₱0.",
    };
  }

  const client = await createSupabaseServerClient();
  const { data, error } = await client.rpc("staff_update_snowaz_price", {
    price_key: key as PriceKey,
    new_amount_minor: amountMinor,
    expected_version: expectedVersion,
    change_note: note,
  });
  if (error || !data) {
    console.warn("Price update rejected by database", { key, code: error?.code });
    return {
      status: "error",
      message: error?.message?.includes("stale")
        ? "Another admin changed pricing. Refresh and review the current value."
        : error?.message?.includes("greater than zero")
          ? "This rate must be greater than ₱0."
          : "The price could not be saved. Please refresh and try again.",
    };
  }

  revalidateTag("pricing", "max");
  revalidatePath("/");
  revalidatePath("/book");
  revalidatePath("/admin");
  revalidatePath("/admin/operations");
  revalidatePath("/admin/prices");
  return {
    status: "success",
    message: "Price saved. New booking quotes now use the updated amount.",
  };
}
