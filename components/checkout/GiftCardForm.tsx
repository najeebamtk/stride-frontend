"use client";

import { useState, useTransition } from "react";
import GiftIcon from "@/components/ui/GiftIcon";
import { applyGiftCard, removeGiftCard } from "@/lib/gift-actions";
import { formatPrice } from "@/lib/format";
import type { AppliedGiftCard } from "@/lib/types";

/**
 * "Pay with a gift card" box in the order summary (sits under the coupon box).
 *
 * Applying calls Magento (applyCodilarGiftCardToCart), which checks the code, balance and
 * expiry and takes up to the order total off. refresh() then re-renders the totals.
 * Nothing is taken off the card until the order is actually placed.
 */
export default function GiftCardForm({ applied }: { applied: AppliedGiftCard | null }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleApply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await applyGiftCard(code);
      if (res.ok) {
        setCode("");
        setOpen(false);
      } else setError(res.message);
    });
  }

  function handleRemove() {
    setError("");
    startTransition(async () => {
      const res = await removeGiftCard();
      if (!res.ok) setError(res.message);
    });
  }

  if (applied) {
    return (
      <div className="mt-4">
        <div
          className={`rounded-xl px-4 py-3 text-sm ${applied.problem ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <GiftIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Gift card <span className="font-mono font-semibold">…{applied.code.slice(-4)}</span>
              </span>
            </span>
            <button
              type="button"
              onClick={handleRemove}
              disabled={pending}
              className="shrink-0 text-stone-600 underline underline-offset-2 hover:text-red-600 disabled:cursor-wait"
            >
              {pending ? "Removing…" : "Remove"}
            </button>
          </div>
          {applied.problem ? (
            <p className="mt-1 text-xs">{applied.problem}</p>
          ) : (
            <p className="mt-1 text-xs text-emerald-800">
              Paying {formatPrice(applied.applied_amount)}. {formatPrice(applied.remaining_after_order)} will stay on the card.
            </p>
          )}
        </div>
        <p aria-live="polite" className="mt-2 min-h-4 text-xs text-red-600">
          {error}
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 flex items-center gap-2 text-sm font-medium text-stone-800 underline-offset-2 hover:underline"
      >
        <GiftIcon className="h-4 w-4" /> Have a gift card?
      </button>
    );
  }

  return (
    <form onSubmit={handleApply} className="mt-4">
      <label htmlFor="gift-card-code" className="flex items-center gap-2 text-sm font-medium text-stone-800">
        <GiftIcon className="h-4 w-4" /> Gift card code
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="gift-card-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="STRD-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoFocus
          className="min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-4 py-2.5 font-mono text-sm uppercase tracking-wide placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-stone-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="rounded-full border border-stone-900 px-5 py-2.5 text-sm font-semibold hover:bg-stone-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-4 text-xs text-red-600">
        {error}
      </p>
    </form>
  );
}
