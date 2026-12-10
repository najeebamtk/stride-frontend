"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { addGiftCardToCart, type BuyGiftCardInput } from "@/lib/gift-actions";
import { openMiniCart } from "@/lib/cart-events";
import { formatPrice, routes } from "@/lib/format";
import type { GiftCardSettings } from "@/lib/types";
import GiftCardArt from "./GiftCardArt";

/**
 * Gift card designer: amount + recipient + message on the right, a live preview on the left.
 *
 * "Add to bag" calls the addGiftCardToCart Server Action, which uses Magento's normal
 * addProductsToCart with the gift card's custom options. Magento checks the amount
 * and sets the line price; the card itself is created once the order is paid.
 */

type Field = keyof BuyGiftCardInput;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GiftCardBuilder({ settings }: { settings: GiftCardSettings }) {
  const presets = settings.preset_amounts;
  const money = (value: number) => formatPrice({ value, currency: settings.currency });

  const [preset, setPreset] = useState<number | "custom">(presets[1] ?? presets[0] ?? "custom");
  const [custom, setCustom] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const amount = preset === "custom" ? Number(custom.replace(/[^0-9.]/g, "")) : preset;
  const amountValid =
    Number.isFinite(amount) &&
    amount > 0 &&
    (presets.includes(amount) || (amount >= settings.min_amount && amount <= settings.max_amount));

  function validate(): Partial<Record<Field, string>> {
    const found: Partial<Record<Field, string>> = {};
    if (!amountValid) found.amount = `Choose an amount between ${money(settings.min_amount)} and ${money(settings.max_amount)}.`;
    if (!recipientName.trim()) found.recipientName = "Who is it for?";
    if (!EMAIL_PATTERN.test(recipientEmail.trim())) found.recipientEmail = "Enter a valid email address.";
    if (!senderName.trim()) found.senderName = "Let them know who it's from.";
    return found;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setAdded(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    startTransition(async () => {
      const res = await addGiftCardToCart({ amount, recipientName, recipientEmail, senderName, message });
      if (res.ok) {
        setAdded(`${money(amount)} gift card for ${recipientName.trim()} added to your bag.`);
        setRecipientName("");
        setRecipientEmail("");
        setMessage("");
        setErrors({});
        openMiniCart();
      } else if (res.field) {
        setErrors({ [res.field]: res.message });
      } else {
        setFormError(res.message);
      }
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-16">
      {/* Live preview */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[2rem] bg-gradient-to-br from-stone-100 to-stone-50 p-6 sm:p-10">
          <GiftCardArt amount={amountValid ? money(amount) : undefined} to={recipientName.trim() || undefined} />
          <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Their email will say</p>
            <p className="mt-2 text-sm text-stone-800">
              Hi {recipientName.trim() || "there"}, {senderName.trim() || "someone"} sent you a Stride gift card.
            </p>
            {message.trim() ? (
              <p className="mt-3 whitespace-pre-line border-l-2 border-accent pl-3 text-sm italic text-stone-600">
                {message.trim()}
              </p>
            ) : (
              <p className="mt-3 text-sm text-stone-400">Add a message to make it personal.</p>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-7">
        <fieldset>
          <legend className="text-sm font-semibold text-stone-900">1. Choose an amount</legend>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {presets.map((value) => (
              <Chip key={value} selected={preset === value} onClick={() => setPreset(value)}>
                {money(value)}
              </Chip>
            ))}
            <Chip selected={preset === "custom"} onClick={() => setPreset("custom")}>
              Other
            </Chip>
          </div>
          {preset === "custom" && (
            <div className="mt-3">
              <label htmlFor="gc-custom" className="sr-only">
                Custom amount
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-stone-500">
                  {settings.currency === "USD" ? "$" : settings.currency}
                </span>
                <input
                  id="gc-custom"
                  inputMode="decimal"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, ""))}
                  placeholder={`${settings.min_amount} – ${settings.max_amount}`}
                  autoFocus
                  aria-invalid={!!errors.amount}
                  aria-describedby="gc-amount-hint"
                  className={`${inputClass(!!errors.amount)} pl-10`}
                />
              </div>
            </div>
          )}
          <p id="gc-amount-hint" className={`mt-2 text-xs ${errors.amount ? "text-red-600" : "text-stone-500"}`}>
            {errors.amount ?? `Any amount from ${money(settings.min_amount)} to ${money(settings.max_amount)}.`}
          </p>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-stone-900">2. Who is it for?</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              id="gc-recipient-name"
              label="Their name"
              value={recipientName}
              onChange={setRecipientName}
              error={errors.recipientName}
              autoComplete="off"
              maxLength={100}
            />
            <TextInput
              id="gc-recipient-email"
              label="Their email"
              type="email"
              value={recipientEmail}
              onChange={setRecipientEmail}
              error={errors.recipientEmail}
              autoComplete="off"
              maxLength={255}
            />
          </div>
          <TextInput
            id="gc-sender-name"
            label="Your name"
            value={senderName}
            onChange={setSenderName}
            error={errors.senderName}
            autoComplete="given-name"
            maxLength={100}
          />
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold text-stone-900">
            3. Add a message <span className="font-normal text-stone-400">(optional)</span>
          </legend>
          <label htmlFor="gc-message" className="sr-only">
            Message
          </label>
          <textarea
            id="gc-message"
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, settings.max_message_length))}
            rows={4}
            placeholder="Happy birthday! Treat yourself to something comfy."
            className={`${inputClass(!!errors.message)} mt-3 resize-none`}
          />
          <p className={`mt-1 flex justify-between text-xs ${errors.message ? "text-red-600" : "text-stone-400"}`}>
            <span>{errors.message ?? ""}</span>
            <span>
              {message.length}/{settings.max_message_length}
            </span>
          </p>
        </fieldset>

        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </p>
        )}
        {added && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>✓ {added}</span>
            <Link href={routes.checkout} className="font-semibold underline underline-offset-2">
              Checkout
            </Link>
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-stone-900 px-6 py-4 text-base font-semibold text-white transition hover:bg-stone-700 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? "Adding…" : `Add to bag${amountValid ? ` · ${money(amount)}` : ""}`}
        </button>
        <p className="text-center text-xs text-stone-500">
          Delivered by email once your order is confirmed. No shipping costs.
        </p>
      </form>
    </div>
  );
}

function inputClass(invalid: boolean) {
  return `w-full rounded-xl border bg-white px-4 py-3 text-sm focus:outline-none focus:ring-1 ${
    invalid ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-stone-300 focus:border-stone-900 focus:ring-stone-900"
  }`;
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
        selected ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:border-stone-900"
      }`}
    >
      {children}
    </button>
  );
}

function TextInput({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  autoComplete,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
  maxLength?: number;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass(!!error)} mt-1.5`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
