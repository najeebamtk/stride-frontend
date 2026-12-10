"use client";

import { useActionState } from "react";
import { subscribeToNewsletter, type NewsletterState } from "@/lib/newsletter-actions";

const initialState: NewsletterState = { status: "idle", message: "" };

/**
 * Email form wired to the subscribeToNewsletter Server Action.
 * useActionState gives us the action's last result and a "pending" flag —
 * like a Magento form post, but without reloading the page.
 */
export default function NewsletterForm() {
  const [state, formAction, pending] = useActionState(subscribeToNewsletter, initialState);

  if (state.status === "success") {
    return (
      <p role="status" className="flex items-center justify-center gap-2 rounded-full bg-emerald-500/15 px-6 py-4 text-sm font-medium text-emerald-300">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12 5 5L20 7" />
        </svg>
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} noValidate className="w-full">
      <div className="flex flex-col gap-3 sm:flex-row sm:rounded-full sm:border sm:border-dark-border sm:bg-dark-card sm:p-1.5 sm:transition-colors sm:focus-within:border-accent">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          aria-invalid={state.status === "error"}
          aria-describedby="newsletter-message"
          className="w-full min-w-0 flex-1 rounded-full border border-dark-border bg-dark-card px-5 py-3.5 text-sm text-white placeholder:text-dark-text focus:border-accent focus:outline-none sm:border-0 sm:bg-transparent sm:py-2.5"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-full bg-accent px-7 py-3.5 text-sm font-bold text-white transition-all duration-200 hover:bg-accent-hover hover:shadow-lg hover:shadow-accent/30 active:scale-[0.97] disabled:cursor-wait disabled:opacity-70 sm:py-2.5"
        >
          {pending ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      <p id="newsletter-message" aria-live="polite" className="mt-3 min-h-5 text-sm text-red-400">
        {state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
