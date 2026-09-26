"use client";

import { useEffect } from "react";
import { showError, showSuccess } from "@/lib/sweetalert";

export function AdminFlashAlert({ saved, error }: { saved?: string; error?: string }) {
  useEffect(() => {
    if (saved) void showSuccess("Changes saved successfully.");
    else if (error === "manual-booking-dates-unavailable") void showError("Those dates are no longer available, or late checkout conflicts with the next booking. Choose different dates or reduce late-checkout hours and try again.");
    else if (error === "manual-booking-failed") void showError("The manual booking could not be saved. Check the details and your access level, then try again.");
    else if (error) void showError("The requested change could not be completed. Check the values and your access level.");
  }, [saved, error]);
  return null;
}
