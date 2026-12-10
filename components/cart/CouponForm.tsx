"use client";

import { useState, useTransition } from "react";
import { applyCoupon, removeCoupon } from "@/lib/cart-actions";

/**
 * "Have a coupon?" box in the cart summary.
 * Shows the applied code with a Remove link, or an input to apply one.
 * If the customer has an unused loyalty reward, offers it as a one-click apply.
 */
export default function CouponForm({
  appliedCode,
  reward,
}: {
  appliedCode?: string;
  reward?: { code: string; percent: number };
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleApply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await applyCoupon(code);
      if (res.ok) setCode("");
      else setError(res.message);
    });
  }

  function handleApplyReward() {
    if (!reward) return;
    setError("");
    startTransition(async () => {
      const res = await applyCoupon(reward.code);
      if (!res.ok) setError(res.message);
    });
  }

  function handleRemove() {
    setError("");
    startTransition(async () => {
      const res = await removeCoupon();
      if (!res.ok) setError(res.message);
    });
  }

  if (appliedCode) {
    return (
      <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm">
        <span className="text-emerald-800">
          Code <strong className="font-semibold">{appliedCode}</strong> applied
        </span>
        <button
          type="button"
          onClick={handleRemove}
          disabled={pending}
          className="text-stone-600 underline underline-offset-2 hover:text-red-600 disabled:cursor-wait"
        >
          {pending ? "Removing…" : "Remove"}
        </button>
      </div>
    );
  }

  return (
    <>
    {reward && (
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm">
        <span>
          <strong className="font-semibold">Your {reward.percent}% loyalty reward</strong>
          <span className="block font-mono text-xs text-stone-600">{reward.code}</span>
        </span>
        <button
          type="button"
          onClick={handleApplyReward}
          disabled={pending}
          className="shrink-0 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-700 disabled:cursor-wait"
        >
          {pending ? "Applying…" : "Use it"}
        </button>
      </div>
    )}
    <form onSubmit={handleApply} className="mt-5">
      <label htmlFor="coupon" className="text-sm font-medium text-stone-800">
        Have a coupon?
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. SAVE10"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-sm uppercase placeholder:normal-case focus:border-stone-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="rounded-full border border-stone-900 px-5 py-2.5 text-sm font-semibold hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Applying…" : "Apply"}
        </button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-4 text-xs text-red-600">
        {error}
      </p>
    </form>
    </>
  );
}
