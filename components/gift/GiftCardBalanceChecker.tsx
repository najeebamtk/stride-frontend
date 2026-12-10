"use client";

import { useState, useTransition } from "react";
import { checkGiftCardBalance } from "@/lib/gift-actions";
import { formatDay, formatPrice } from "@/lib/format";
import type { GiftCardBalance } from "@/lib/types";
import GiftCardStatusBadge from "./GiftCardStatusBadge";

/** "Check your balance" box on /gift-cards. Asks Magento (codilarGiftCardBalance) with the code. */
export default function GiftCardBalanceChecker() {
  const [code, setCode] = useState("");
  const [card, setCard] = useState<GiftCardBalance | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCard(null);
    startTransition(async () => {
      const res = await checkGiftCardBalance(code);
      if (res.ok) setCard(res.card);
      else setError(res.message);
    });
  }

  return (
    <div className="rounded-3xl border border-stone-200 p-6 sm:p-8">
      <form onSubmit={handleSubmit}>
        <label htmlFor="gc-balance-code" className="block text-sm font-medium text-stone-800">
          Gift card code
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="gc-balance-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="STRD-XXXX-XXXX-XXXX"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-5 py-3 font-mono text-sm uppercase tracking-wide placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-stone-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={pending || !code.trim()}
            className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Checking…" : "Check balance"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-5">
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {card && (
          <div className="rounded-2xl bg-stone-50 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-sm text-stone-500">{card.masked_code}</span>
              <GiftCardStatusBadge status={card.status} />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight">{formatPrice(card.balance)}</p>
            <p className="text-sm text-stone-500">
              available
              {card.expires_at && card.status !== "EXPIRED" && <> · use by {formatDay(card.expires_at)}</>}
              {card.expires_at && card.status === "EXPIRED" && <> · expired {formatDay(card.expires_at)}</>}
            </p>
          </div>
        )}
        {!error && !card && <p className="text-sm text-stone-400">Your balance will show here.</p>}
      </div>
    </div>
  );
}
