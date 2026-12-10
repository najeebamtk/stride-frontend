"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addToCart } from "@/lib/cart-actions";
import { openMiniCart } from "@/lib/cart-events";
import { routes } from "@/lib/format";

/**
 * Quantity picker + "Add to Cart" on the product page.
 *
 * Client Component (it reacts to clicks); the real work happens in the
 * addToCart Server Action. After it succeeds, the action calls refresh(),
 * so the header's bag count updates by itself.
 */
export default function AddToCartForm({
  sku,
  productName,
  inStock,
}: {
  sku: string;
  productName: string;
  inStock: boolean;
}) {
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ type: "added" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (result?.type !== "added") return;
    const timer = setTimeout(() => setResult(null), 5000);
    return () => clearTimeout(timer);
  }, [result]);

  if (!inStock) {
    return (
      <button disabled className="w-full cursor-not-allowed rounded-full bg-stone-200 px-8 py-4 text-base font-semibold text-stone-500 sm:w-auto">
        Out of Stock
      </button>
    );
  }

  function handleAdd() {
    setResult(null);
    startTransition(async () => {
      const res = await addToCart(sku, quantity);
      if (res.ok) openMiniCart();
      setResult(
        res.ok
          ? { type: "added", message: `${productName} added to your bag.` }
          : { type: "error", message: res.message },
      );
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <QuantityStepper value={quantity} onChange={setQuantity} disabled={pending} />
        <button
          type="button"
          onClick={handleAdd}
          disabled={pending}
          className="flex-1 rounded-full bg-stone-900 px-8 py-4 text-base font-semibold text-white transition hover:bg-stone-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:flex-none"
        >
          {pending ? "Adding…" : "Add to Cart"}
        </button>
      </div>

      <div aria-live="polite" className="mt-3 min-h-6 text-sm">
        {result?.type === "added" && (
          <p className="text-emerald-700">
            {result.message}{" "}
            <Link href={routes.cart} className="font-semibold underline underline-offset-2">
              View bag →
            </Link>
          </p>
        )}
        {result?.type === "error" && <p className="text-red-600">{result.message}</p>}
      </div>
    </div>
  );
}

export function QuantityStepper({
  value,
  onChange,
  disabled,
  min = 1,
  max = 99,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-stone-300">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className="h-11 w-11 rounded-full text-lg text-stone-600 hover:bg-stone-100 disabled:opacity-40"
      >
        −
      </button>
      <span aria-live="polite" className="w-8 text-center text-sm font-semibold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className="h-11 w-11 rounded-full text-lg text-stone-600 hover:bg-stone-100 disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
