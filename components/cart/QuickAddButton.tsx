"use client";

import { useEffect, useState, useTransition } from "react";
import { addToCart } from "@/lib/cart-actions";
import { openMiniCart } from "@/lib/cart-events";

/**
 * "Quick add" button on product cards.
 *
 * Client Component because it reacts to clicks and shows a loading/added state.
 * The actual work happens in the addToCart Server Action, which talks to Magento.
 */
export default function QuickAddButton({ sku, productName }: { sku: string; productName: string }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "added" | "error">("idle");
  const [error, setError] = useState("");

  // Go back to the normal label a few seconds after success / failure.
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), status === "error" ? 4000 : 2500);
    return () => clearTimeout(timer);
  }, [status]);

  function handleClick() {
    startTransition(async () => {
      const result = await addToCart(sku);
      if ("message" in result) {
        setError(result.message);
        setStatus("error");
      } else {
        setStatus("added");
        openMiniCart();
      }
    });
  }

  const label = pending
    ? "Adding…"
    : status === "added"
      ? "Added to cart"
      : status === "error"
        ? "Try again"
        : "Quick add";

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-label={`Add ${productName} to cart`}
        className={`flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg transition-all duration-200 active:scale-[0.97] disabled:cursor-wait ${
          status === "added"
            ? "bg-emerald-600 text-white"
            : status === "error"
              ? "bg-red-600 text-white"
              : "bg-stone-900 text-white hover:bg-accent"
        }`}
      >
        {pending ? <Spinner /> : status === "added" ? <CheckIcon /> : <PlusIcon />}
        {label}
      </button>
      <p aria-live="polite" className="sr-only">
        {status === "added" ? `${productName} added to cart` : status === "error" ? error : ""}
      </p>
      {status === "error" && (
        <p className="mt-2 rounded-lg bg-white/95 px-3 py-1.5 text-center text-xs text-red-700 shadow">
          {error}
        </p>
      )}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 5 5L20 7" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg aria-hidden className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
