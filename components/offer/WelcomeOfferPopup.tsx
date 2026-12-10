"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { WELCOME_OFFER } from "@/lib/coupons";
import { routes } from "@/lib/format";

/**
 * "10% off your first order" popup for guests.
 *
 * - Opens a few seconds after a guest's first visit (not instantly; that annoys people).
 * - Once closed (or after they click "Create account"), it's remembered in
 *   localStorage and doesn't come back on this browser for 30 days.
 * - Never shown on the sign-in / sign-up pages, where it would get in the way.
 */

const STORAGE_KEY = "stride_welcome_offer_seen";
const SHOW_AFTER_MS = 4000;
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

function alreadySeen() {
  try {
    const seenAt = Number(localStorage.getItem(STORAGE_KEY));
    return seenAt > 0 && Date.now() - seenAt < REMEMBER_MS;
  } catch {
    return false; // storage blocked (private mode etc.) → just show it once per page load
  }
}

function markSeen() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export default function WelcomeOfferPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);

  const onAuthPage = pathname.startsWith("/account");

  // Schedule the popup.
  useEffect(() => {
    if (onAuthPage || alreadySeen()) return;
    const timer = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [onAuthPage]);

  // While open: Esc closes, focus goes into the dialog, page behind doesn't scroll.
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markSeen();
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
  }, [open]);

  function close() {
    markSeen();
    setOpen(false);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(WELCOME_OFFER.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is visible anyway */
    }
  }

  if (!open || onAuthPage) return null;

  const registerHref = `${routes.register}?redirect=${encodeURIComponent(pathname)}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-offer-title"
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

        <div className="bg-stone-900 px-8 pb-8 pt-10 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-light">Welcome offer</p>
          <h2 id="welcome-offer-title" className="mt-3 text-4xl font-bold tracking-tight">
            {WELCOME_OFFER.percent}% off
          </h2>
          <p className="mt-2 text-sm text-stone-300">your first order when you create an account</p>
        </div>

        <div className="px-8 pb-8 pt-6 text-center">
          <p className="text-xs text-stone-500">Use this code in your bag</p>
          <button
            type="button"
            onClick={copyCode}
            className="mt-2 inline-flex items-center gap-3 rounded-xl border-2 border-dashed border-stone-300 px-5 py-3 hover:border-stone-900"
            aria-label={`Copy code ${WELCOME_OFFER.code}`}
          >
            <span className="font-mono text-xl font-bold tracking-[0.2em]">{WELCOME_OFFER.code}</span>
            <span className="text-xs font-semibold text-accent">{copied ? "Copied!" : "Copy"}</span>
          </button>

          <Link
            href={registerHref}
            onClick={markSeen}
            className="mt-6 block w-full rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-stone-700"
          >
            Create account
          </Link>
          <p className="mt-3 text-xs text-stone-500">
            Already have one?{" "}
            <Link href={`${routes.login}?redirect=${encodeURIComponent(pathname)}`} onClick={markSeen} className="font-semibold text-stone-900 underline underline-offset-2">
              Sign in
            </Link>
          </p>
          <button type="button" onClick={close} className="mt-4 text-xs text-stone-400 hover:text-stone-600">
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
