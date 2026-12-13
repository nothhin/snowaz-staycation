"use client";

import { useEffect, useState } from "react";

export function StickyMobileCta({ startingRateLabel }: { startingRateLabel: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("home");
    const availability = document.getElementById("availability");
    if (!hero || !availability) return;

    let heroVisible = true;
    let availabilityVisible = false;

    const update = () => setVisible(!heroVisible && !availabilityVisible);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target.id === "home") heroVisible = entry.isIntersecting;
          if (entry.target.id === "availability") availabilityVisible = entry.isIntersecting;
        }
        update();
      },
      { threshold: 0.1 },
    );

    observer.observe(hero);
    observer.observe(availability);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <div className="gb-sticky-mobile-cta" role="region" aria-label="Quick booking bar">
      <div>
        <small>The Golden Bloom Cebu</small>
        <strong>From {startingRateLabel}/night</strong>
      </div>
      <a className="gold-button" href="#availability">
        Check dates
      </a>
    </div>
  );
}
