"use client";

import { useState, useTransition, type ReactNode } from "react";
import GiftIcon from "@/components/ui/GiftIcon";
import { saveGiftOptions } from "@/lib/gift-actions";
import { formatPrice } from "@/lib/format";
import type { CartGiftOptions, CheckoutCart } from "@/lib/types";

/**
 * Checkout step "Gift options": wrapping, a gift message, and a gift receipt (no prices in the box).
 *
 * BACKEND: one Server Action, saveGiftOptions → Magento mutation setCodilarGiftOptionsOnCart.
 * Magento stores the choices on the cart, adds the wrapping fee to the totals, and copies
 * everything to the order when it's placed. The message uses Magento's own gift message
 * feature, so it also shows in the admin order view.
 */

const MAX_MESSAGE = 500;

/** Has the shopper already chosen anything gift-related on this cart? */
export function hasChosenGiftOptions(cart: CheckoutCart) {
  const g = cart.codilar_gift_options;
  return !!g && (g.gift_wrap || g.gift_receipt || !!cart.gift_message?.message);
}

/** One-line summary shown when the step is collapsed. */
export function giftSummary(cart: CheckoutCart) {
  const g = cart.codilar_gift_options;
  if (!g) return null;
  const parts: string[] = [];
  if (g.gift_wrap) parts.push(g.gift_wrap_label);
  if (cart.gift_message?.message) parts.push(`Message to ${cart.gift_message.to}`);
  if (g.gift_receipt) parts.push("No prices in the parcel");
  return parts.length ? parts.join(" · ") : "No gift options";
}

export default function GiftOptionsForm({
  cart,
  options,
  onDone,
}: {
  cart: CheckoutCart;
  options: CartGiftOptions;
  onDone: () => void;
}) {
  const shipping = cart.shipping_addresses[0];
  const saved = cart.gift_message;

  // Sensible defaults: "To" = the person it's shipped to (when it's a gift), "From" = the buyer.
  const defaultTo = options.ship_as_gift && shipping ? `${shipping.firstname} ${shipping.lastname}`.trim() : "";
  const defaultFrom = cart.billing_address?.firstname ?? (options.ship_as_gift ? "" : shipping?.firstname ?? "");

  const [wrap, setWrap] = useState(options.gift_wrap);
  const [receipt, setReceipt] = useState(options.gift_receipt || options.ship_as_gift);
  const [withMessage, setWithMessage] = useState(!!saved?.message);
  const [to, setTo] = useState(saved?.to || defaultTo);
  const [from, setFrom] = useState(saved?.from || defaultFrom);
  const [message, setMessage] = useState(saved?.message ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [skipping, setSkipping] = useState(false);

  const wrapFee = options.gift_wrap_fee;

  function submit(skip: boolean) {
    setError("");
    if (!skip && withMessage && message.trim()) {
      if (!to.trim() || !from.trim()) {
        setError("Please add who the message is to and who it's from.");
        return;
      }
    }
    setSkipping(skip);
    startTransition(async () => {
      const res = await saveGiftOptions(
        skip
          ? { giftWrap: false, giftReceipt: false, message: null }
          : {
              giftWrap: wrap,
              giftReceipt: receipt,
              message: withMessage && message.trim() ? { to, from, message } : null,
            },
      );
      if (res.ok) onDone();
      else setError(res.message);
    });
  }

  return (
    <div className="space-y-4">
      {options.gift_wrap_available && (
        <OptionCard
          checked={wrap}
          onChange={setWrap}
          title={options.gift_wrap_label}
          description="Hand-wrapped in our signature paper with a ribbon. Ready to give."
          price={wrapFee.value > 0 ? `+${formatPrice(wrapFee)}` : "Free"}
          icon={<GiftIcon className="h-5 w-5" />}
        />
      )}

      {options.gift_message_available && (
        <div className={`rounded-xl border transition ${withMessage ? "border-stone-900" : "border-stone-200"}`}>
          <OptionCard
            bare
            checked={withMessage}
            onChange={setWithMessage}
            title="Add a gift message"
            description="Printed on a card and tucked in with the shoes."
            price="Free"
            icon={<NoteIcon />}
          />
          {withMessage && (
            <div className="space-y-4 border-t border-stone-200 px-4 pb-4 pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="To" value={to} onChange={setTo} maxLength={100} autoComplete="off" />
                <TextField label="From" value={from} onChange={setFrom} maxLength={100} autoComplete="given-name" />
              </div>
              <div>
                <label htmlFor="gift-message" className="block text-sm font-medium text-stone-800">
                  Message
                </label>
                <textarea
                  id="gift-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
                  rows={4}
                  placeholder="Happy birthday! Hope these take you somewhere amazing."
                  className="mt-1.5 w-full resize-none rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
                <p className="mt-1 text-right text-xs text-stone-400">
                  {message.length}/{MAX_MESSAGE}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <OptionCard
        checked={receipt}
        onChange={setReceipt}
        title="Gift receipt"
        description="We leave prices and the invoice out of the parcel. The receipt is emailed to you instead."
        price="Free"
        icon={<ReceiptIcon />}
      />

      <p role="alert" aria-live="polite" className={error ? "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" : "sr-only"}>
        {error}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row-reverse">
        <button
          type="button"
          onClick={() => submit(false)}
          disabled={pending}
          className="flex-1 rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-wait disabled:opacity-70"
        >
          {pending && !skipping ? "Saving…" : "Continue to payment"}
        </button>
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={pending}
          className="rounded-full border border-stone-300 px-6 py-3.5 text-sm font-semibold transition hover:border-stone-900 disabled:cursor-wait disabled:opacity-70"
        >
          {pending && skipping ? "Saving…" : "No gift options"}
        </button>
      </div>
    </div>
  );
}

function OptionCard({
  checked,
  onChange,
  title,
  description,
  price,
  icon,
  bare,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  description: string;
  price: string;
  icon: ReactNode;
  /** Inside another bordered box: no own border. */
  bare?: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 px-4 py-4 transition ${
        bare ? "" : `rounded-xl border ${checked ? "border-stone-900 bg-stone-50" : "border-stone-200 hover:border-stone-400"}`
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          checked ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600"
        }`}
      >
        {icon}
      </span>
      <span className="flex-1 text-sm">
        <span className="flex items-center justify-between gap-3">
          <span className="font-semibold text-stone-900">{title}</span>
          <span className="shrink-0 font-semibold text-stone-700">{price}</span>
        </span>
        <span className="mt-0.5 block text-xs text-stone-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-stone-900"
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  maxLength,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  autoComplete?: string;
}) {
  const id = `gift-${label.toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
      />
    </div>
  );
}

function NoteIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z" />
      <path d="M9 8h6M9 12h6" />
    </svg>
  );
}
