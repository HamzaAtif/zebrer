"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/commerce/promotion";

export function Countdown({ endsAt, serverNow }: { endsAt: string; serverNow: string }) {
  const [now, setNow] = useState(() => new Date(serverNow));
  useEffect(() => {
    const anchor = Date.parse(serverNow) - Date.now();
    const tick = () => setNow(new Date(Date.now() + anchor));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const value = countdownParts(endsAt, now);
  if (value.expired) return <p className="campaign-ended">This campaign has ended.</p>;
  return (
    <div className="countdown" aria-label={`${value.days} days ${value.hours} hours ${value.minutes} minutes ${value.seconds} seconds remaining`}>
      {(["days", "hours", "minutes", "seconds"] as const).map((unit) => (
        <span className="countdown-cell" key={unit}><b>{String(value[unit]).padStart(2, "0")}</b><small>{unit}</small></span>
      ))}
    </div>
  );
}

