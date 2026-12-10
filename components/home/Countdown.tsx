"use client";

import { useEffect, useState } from "react";

/**
 * Live countdown to the real end of a sale: the end of `endsOn` (the "Special Price To"
 * date from Magento), in the shopper's local time.
 *
 * It never restarts on its own: when it reaches zero it says the offer has ended.
 * (A timer that silently resets every week is "false urgency", one of the banned
 * dark patterns, and shoppers quickly stop trusting it.)
 *
 * The time is only read in the browser (inside useEffect). Reading the clock while
 * the server pre-renders would bake one fixed time into the cached page.
 */

/** "2026-12-15" → 23:59:59.999 on that day, local time. */
function endOfDay(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59, 999);
}

export default function Countdown({ endsOn }: { endsOn: string }) {
  const [msLeft, setMsLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = endOfDay(endsOn).getTime();
    const tick = () => setMsLeft(end - Date.now());
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [endsOn]);

  if (msLeft !== null && msLeft <= 0) {
    return <p className="text-base font-semibold text-white">This offer has ended.</p>;
  }

  const total = Math.max(0, Math.floor((msLeft ?? 0) / 1000));
  const units = [
    { label: "Days", value: Math.floor(total / 86400) },
    { label: "Hours", value: Math.floor((total % 86400) / 3600) },
    { label: "Mins", value: Math.floor((total % 3600) / 60) },
    { label: "Secs", value: total % 60 },
  ];

  return (
    <div role="timer" aria-label="Time left on this offer" className="flex gap-2 sm:gap-3">
      {units.map((unit) => (
        <div
          key={unit.label}
          className="flex w-16 flex-col items-center rounded-xl border border-dark-border bg-dark-card py-3 sm:w-20"
        >
          <span className="text-2xl font-bold tabular-nums text-white sm:text-3xl">
            {msLeft === null ? "--" : String(unit.value).padStart(2, "0")}
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-widest text-dark-text sm:text-xs">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
