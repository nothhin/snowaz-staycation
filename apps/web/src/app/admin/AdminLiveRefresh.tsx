"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLiveRefresh() {
  const router = useRouter();
  const [lastUpdated, setLastUpdated] = useState(() => new Date());

  useEffect(() => {
    let lastRefreshAt = Date.now();
    const refresh = (force = false) => {
      const now = Date.now();
      if (!force && now - lastRefreshAt < 15_000) return;
      lastRefreshAt = now;
      router.refresh();
      setLastUpdated(new Date());
    };
    const refreshNow = () => refresh(true);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh(false);
    };
    const interval = window.setInterval(() => refreshWhenVisible(), 60_000);
    window.addEventListener("snowaz:admin-changed", refreshNow);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("snowaz:admin-changed", refreshNow);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [router]);

  return (
    <small>
      {`Auto-updated ${lastUpdated.toLocaleTimeString("en-PH", {
        hour: "numeric",
        minute: "2-digit",
      })}`}
    </small>
  );
}
