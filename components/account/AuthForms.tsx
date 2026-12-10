"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthFormState } from "@/lib/auth-actions";
import { routes } from "@/lib/format";

/**
 * Sign-in and sign-up forms.
 *
 * useActionState wires a <form> to a Server Action and gives back its last
 * result (an error message) plus a "pending" flag — like posting a Magento
 * form, but without a full page reload. On success the action redirects.
 */

const initialState: AuthFormState = {};

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="redirect" value={redirectTo} />
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" />
      <ErrorMessage message={state.error} />
      <SubmitButton pending={pending} label="Sign in" pendingLabel="Signing in…" />
      <p className="text-center text-sm text-stone-600">
        New here?{" "}
        <Link href={withRedirect(routes.register, redirectTo)} className="font-semibold text-stone-900 underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(signUp, initialState);
  const v = state.values ?? {};

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="redirect" value={redirectTo} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstname" autoComplete="given-name" defaultValue={v.firstname} />
        <Field label="Last name" name="lastname" autoComplete="family-name" defaultValue={v.lastname} />
      </div>
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, using 3 of: lowercase, uppercase, numbers, symbols."
      />
      <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" />
      <label className="flex items-center gap-3 text-sm text-stone-700">
        <input type="checkbox" name="newsletter" className="h-4 w-4 rounded border-stone-300 accent-stone-900" />
        Email me about new drops and offers
      </label>
      <ErrorMessage message={state.error} />
      <SubmitButton pending={pending} label="Create account" pendingLabel="Creating account…" />
      <p className="text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href={withRedirect(routes.login, redirectTo)} className="font-semibold text-stone-900 underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </form>
  );
}

/* ——— small building blocks ——— */

function withRedirect(path: string, redirectTo: string) {
  return redirectTo === routes.account ? path : `${path}?redirect=${encodeURIComponent(redirectTo)}`;
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
}) {
  const id = `field-${name}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        // key forces React to re-apply defaultValue after a failed submit
        key={defaultValue}
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-stone-500">
          {hint}
        </p>
      )}
    </div>
  );
}

function ErrorMessage({ message }: { message?: string }) {
  return (
    <p role="alert" aria-live="polite" className={message ? "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" : "sr-only"}>
      {message ?? ""}
    </p>
  );
}

function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
