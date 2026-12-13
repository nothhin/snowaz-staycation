"use client";

import { useState } from "react";
import { calculateSnowazBookingReceipt } from "@casa-marga/shared/booking";
import { formatPhpMinor } from "@casa-marga/shared/pricing";
import { usePricing } from "../PricingProvider";
import BookingPriceReceipt from "../BookingPriceReceipt";
import styles from "./book.module.css";

type BookingPriceFieldsProps = {
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: string;
};

export default function BookingPriceFields({
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = "2",
}: BookingPriceFieldsProps) {
  const { prices, version } = usePricing();
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(() => Number(initialGuests) || 2);
  const bedroomChoice = "both_bedrooms" as const;
  const [parkingType, setParkingType] = useState<"none" | "car" | "motorcycle">(
    "none",
  );
  const [excessCheckoutHours, setExcessCheckoutHours] = useState(0);
  let quotedTotalMinor = 0;
  try { quotedTotalMinor = calculateSnowazBookingReceipt(checkIn, checkOut, guests, bedroomChoice, parkingType, excessCheckoutHours, prices).totalMinor; } catch { /* Dates may still be incomplete. */ }

  return (
    <>
      <input type="hidden" name="priceVersion" value={version} />
      <input type="hidden" name="quotedTotalMinor" value={quotedTotalMinor} />
      <div className={styles.grid}>
        <label>
          <span>Check-in</span>
          <input
            name="checkIn"
            type="date"
            value={checkIn}
            onChange={(event) => setCheckIn(event.target.value)}
            required
          />
        </label>
        <label>
          <span>Check-out</span>
          <input
            name="checkOut"
            type="date"
            value={checkOut}
            onChange={(event) => setCheckOut(event.target.value)}
            required
          />
        </label>
      </div>
      <label>
        <span>Excess checkout time (optional)</span>
        <select name="excessCheckoutHours" value={excessCheckoutHours} onChange={(event) => setExcessCheckoutHours(Number(event.target.value))}>
          {[0, 1, 2, 3].map((hours) => <option key={hours} value={hours}>{hours === 0 ? "No excess time" : `${hours} hour${hours === 1 ? "" : "s"} — ${formatPhpMinor(hours * prices.late_checkout_hourly_rate)}`}</option>)}
        </select>
        <small>Check-out is 11:00 AM. More than 3 hours may be charged as half-day or an additional night, subject to availability.</small>
      </label>
      <input type="hidden" name="bedroomChoice" value="both_bedrooms" />
      <label>
        <span>Number of guests (maximum 6)</span>
        <select
          name="guests"
          value={guests}
          onChange={(event) => setGuests(Number(event.target.value))}
          required
        >
          {Array.from({ length: 6 }, (_, index) => index + 1).map(
            (guestCount) => (
              <option key={guestCount} value={guestCount}>
                {guestCount} guest{guestCount === 1 ? "" : "s"}
                {guestCount === 6 ? ` (+${formatPhpMinor(prices.additional_guest_nightly_rate)}/night excess pax)` : ""}
              </option>
            ),
          )}
        </select>
        <small>
          Whole 2-bedroom unit: {formatPhpMinor(prices.both_bedrooms_nightly_rate)}/night for up to 5 guests. Only 1 excess guest (6th pax) is allowed at +{formatPhpMinor(prices.additional_guest_nightly_rate)}/night.
        </small>
      </label>
      <label>
        <span>Overnight parking (optional)</span>
        <select
          name="parkingType"
          value={parkingType}
          onChange={(event) =>
            setParkingType(event.target.value as typeof parkingType)
          }
        >
          <option value="none">No parking</option>
          <option value="car">Car — {formatPhpMinor(prices.car_parking_nightly_rate)}/night</option>
          <option value="motorcycle">Motorcycle — {formatPhpMinor(prices.motorcycle_parking_nightly_rate)}/night</option>
        </select>
      </label>
      <BookingPriceReceipt
        checkIn={checkIn}
        checkOut={checkOut}
        guests={guests}
        bedroomChoice={bedroomChoice}
        parkingType={parkingType}
        excessCheckoutHours={excessCheckoutHours}
      />
    </>
  );
}
