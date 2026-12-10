"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { openMiniCart } from "@/lib/cart-events";
import { routes } from "@/lib/format";
import { moveWishlistItemToCart, removeWishlistItem } from "@/lib/wishlist-actions";

/** "Move to bag" (or "Choose size" / "Out of stock") under a wishlist card. */
export function WishlistCardActions({
  itemId,
  sku,
  urlKey,
  needsOptions,
  inStock,
}: {
  itemId: string;
  sku: string;
  urlKey: string;
  /** Configurable shoes need a size picked on the product page first. */
  needsOptions: boolean;
  inStock: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  if (!inStock) {
    return (
      <button disabled className="w-full cursor-not-allowed rounded-full bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-400">
        Out of stock
      </button>
    );
  }

  if (needsOptions) {
    return (
      <Link
        href={routes.product(urlKey)}
        className="block w-full rounded-full border border-stone-900 px-4 py-2.5 text-center text-sm font-semibold text-stone-900 hover:bg-stone-900 hover:text-white"
      >
        Choose size
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError("");
          startTransition(async () => {
            const res = await moveWishlistItemToCart(itemId, sku);
            if (res.ok) openMiniCart();
            else setError(res.message ?? "Couldn't add to bag.");
          });
        }}
        className="w-full rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-700 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Moving…" : "Move to bag"}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

/** The round ✕ in the corner of a wishlist card. */
export function RemoveFromWishlistButton({ itemId, productName }: { itemId: string; productName: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(async () => { await removeWishlistItem(itemId); })}
      aria-label={`Remove ${productName} from wishlist`}
      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-600 shadow-sm transition-colors hover:bg-white hover:text-stone-900 disabled:opacity-50"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}
