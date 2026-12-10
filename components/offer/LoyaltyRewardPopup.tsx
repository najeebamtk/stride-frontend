"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { routes } from "@/lib/format";

/**
 * Loyalty reward popup for signed-in customers, in two versions:
 *   - "progress": not earned yet → "Place 3 orders, get 30% off" with how far they are
 *   - "unlocked": has an unused code → "You've unlocked 30% off" with the code
 *
 * - Each version is shown once: closing it is remembered in localStorage
 *   (the unlocked one per code), so it never nags. The announcement bar keeps
 *   a quiet reminder.
 * - Not shown in the bag or checkout.
 */

const PROGRESS_KEY = "stride_loyalty_intro_seen";
const UNLOCKED_PREFIX = "stride_loyalty_popup_seen:";
const SHOW_AFTER_MS = 1200;

type Props =
  | { kind: "progress"; percent: number; ordersRequired: number; ordersPlaced: number }
  | { kind: "unlocked"; percent: number; ordersRequired: number; code: string };

function alreadySeen(key: string) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function remember(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export default function LoyaltyRewardPopup(props: Props) {
  const { percent, ordersRequired } = props;
  const code = props.kind === "unlocked" ? props.code : null;
  const storageKey = code ? UNLOCKED_PREFIX + code : PROGRESS_KEY;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);

  const hidden = pathname.startsWith("/cart") || pathname.startsWith("/checkout");

  useEffect(() => {
    if (hidden || alreadySeen(storageKey)) return;
    const timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [hidden, storageKey]);

  // While open: Esc closes, focus goes into the dialog, page behind doesn't scroll.
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        remember(storageKey);
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, storageKey]);

  function close() {
    remember(storageKey);
    setOpen(false);
  }

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is visible anyway */
    }
  }

  if (!open || hidden) return null;

  const done = props.kind === "progress" ? Math.min(props.ordersPlaced, ordersRequired) : ordersRequired;
  const left = ordersRequired - done;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="loyalty-reward-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <button
          ref={closeButton}
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {props.kind === "unlocked" ? (
          <>
        <div className="bg-stone-900 px-8 pb-8 pt-10 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-light">🎉 Loyalty reward unlocked</p>
          <h2 id="loyalty-reward-title" className="mt-3 text-4xl font-bold tracking-tight">
            {percent}% off
          </h2>
          <p className="mt-2 text-sm text-stone-300">
            your next order, as a thank-you for your {ordersRequired} orders
          </p>
        </div>

        <div className="px-8 pb-8 pt-6 text-center">
          <p className="text-xs text-stone-500">Your personal code (works once)</p>
          <button
            type="button"
            onClick={copyCode}
            className="mt-2 inline-flex items-center gap-3 rounded-xl border-2 border-dashed border-stone-300 px-5 py-3 hover:border-stone-900"
            aria-label={`Copy code ${code}`}
          >
            <span className="font-mono text-lg font-bold tracking-[0.15em]">{code}</span>
            <span className="text-xs font-semibold text-accent">{copied ? "Copied!" : "Copy"}</span>
          </button>

          <Link
            href={routes.cart}
            onClick={() => remember(storageKey)}
            className="mt-6 block w-full rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-stone-700"
          >
            Use it now
          </Link>
          <button type="button" onClick={close} className="mt-4 text-xs text-stone-400 hover:text-stone-600">
            Save it for later
          </button>
          <p className="mt-2 text-xs text-stone-400">You can always find it in My account.</p>
        </div>
          </>
        ) : (
          <>
        <div className="bg-stone-900 px-8 pb-8 pt-10 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-light">Loyalty reward</p>
          <h2 id="loyalty-reward-title" className="mt-3 text-3xl font-bold tracking-tight">
            Place {ordersRequired} orders, get {percent}% off
          </h2>
          <p className="mt-2 text-sm text-stone-300">
            After your {ordersRequired === 3 ? "third" : `${ordersRequired}th`} order you get a personal code for {percent}% off your next one.
          </p>
        </div>

        <div className="px-8 pb-8 pt-6 text-center">
          <p className="text-sm font-semibold">
            {done} of {ordersRequired} orders placed
          </p>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: ordersRequired }, (_, i) => (
              <div key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-stone-900" : "bg-stone-200"}`} />
            ))}
          </div>
          <p className="mt-3 text-xs text-stone-500">
            {left === 1 ? "Just 1 more order to go." : `${left} more orders to go.`} You can track this in My account.
          </p>
          <button
            type="button"
            onClick={close}
            className="mt-6 block w-full rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-stone-700"
          >
            Start shopping
          </button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
