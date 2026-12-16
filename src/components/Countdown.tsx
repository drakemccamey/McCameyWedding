"use client";

import { useEffect, useMemo, useState } from "react";
import { site } from "@/lib/site";

type Remaining = { days: number; hours: number; minutes: number; seconds: number };

function getRemaining(): Remaining {
  const diff = Math.max(0, new Date(site.weddingDateISO).getTime() - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export default function Countdown({ compact = false }: { compact?: boolean }) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    const update = () => setRemaining(getRemaining());
    const initial = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  const units = useMemo(
    () => [
      { value: remaining?.days ?? "—", label: "Days" },
      { value: remaining?.hours ?? "—", label: "Hours" },
      { value: remaining?.minutes ?? "—", label: "Minutes" },
      { value: remaining?.seconds ?? "—", label: "Seconds" },
    ],
    [remaining],
  );

  if (compact) {
    return <span>{remaining ? `${remaining.days} days to go!` : "Counting down…"}</span>;
  }

  return (
    <div className="countdown" aria-label={remaining ? `${remaining.days} days until the wedding` : "Wedding countdown"}>
      {units.map((unit) => (
        <div className="countdown-unit" key={unit.label}>
          <strong>{unit.value}</strong>
          <span>{unit.label}</span>
        </div>
      ))}
    </div>
  );
}
