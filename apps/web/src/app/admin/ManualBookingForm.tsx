"use client";

import styles from "./admin.module.css";
import { createManualBooking } from "./actions";
import { usePricing } from "../PricingProvider";
import { formatPhpMinor } from "@casa-marga/shared/pricing";

export function ManualBookingForm() {
  const { prices } = usePricing();
  return (
    <section id="manual-booking" className={styles.compactPanel}>
      <p className={styles.eyebrow}>Front desk</p>
      <h2>Book for a walk-in guest</h2>
      <p>
        Whole 2-bedroom unit ({formatPhpMinor(prices.both_bedrooms_nightly_rate)}/night for up to 5
        pax, +{formatPhpMinor(prices.additional_guest_nightly_rate)}/night for 6th pax). Creates a
        24-hour deposit hold.
      </p>
      <form action={createManualBooking} className={styles.bookingForm}>
        <input type="hidden" name="bedroom" value="both_bedrooms" />
        <input name="fullName" placeholder="Guest full name" required minLength={2} maxLength={120} />
        <input name="phone" placeholder="Phone number" required minLength={7} maxLength={30} />
        <input name="email" type="email" placeholder="Email (optional)" />
        <label>
          Check-in
          <input name="checkIn" type="date" required />
        </label>
        <label>
          Check-out
          <input name="checkOut" type="date" required />
        </label>
        <label>
          Guests (max 6)
          <input name="guests" type="number" min="1" max="6" defaultValue="2" required />
        </label>
        <label>
          Excess checkout time
          <select name="excessCheckoutHours" defaultValue="0">
            <option value="0">None</option>
            {[1, 2, 3].map((hours) => (
              <option key={hours} value={hours}>
                {hours} hour{hours > 1 ? "s" : ""} —{" "}
                {formatPhpMinor(hours * prices.late_checkout_hourly_rate)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Contact method
          <select name="contact" defaultValue="phone">
            <option value="phone">Phone</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="messenger">Messenger</option>
            <option value="email">Email</option>
          </select>
        </label>
        <textarea name="requests" placeholder="Notes (optional)" maxLength={1000} />
        <button type="submit">Create manual booking</button>
      </form>
    </section>
  );
}
