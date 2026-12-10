"use client";

import { useState, useTransition } from "react";
import { removeCartItem, updateCartItem } from "@/lib/cart-actions";
import { QuantityStepper } from "./AddToCartForm";

/**
 * Quantity stepper + Remove link for one line on the cart page.
 * Each click calls a Server Action; refresh() inside it re-renders the
 * cart page with Magento's new totals.
 */
export default function CartItemControls({
  uid,
  quantity,
  productName,
}: {
  uid: string;
  quantity: number;
  productName: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError("");
    startTransition(async () => {
      const res = await action();
      if (!res.ok) setError(res.message ?? "Something went wrong.");
    });
  }

  return (
    <div className={pending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <div className="flex items-center gap-4">
        <QuantityStepper
          value={quantity}
          disabled={pending}
          onChange={(next) => run(() => updateCartItem(uid, next))}
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => removeCartItem(uid))}
          aria-label={`Remove ${productName} from cart`}
          className="text-sm text-stone-500 underline-offset-2 hover:text-red-600 hover:underline disabled:cursor-wait"
        >
          Remove
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
