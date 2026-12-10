"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactField, type ContactState } from "@/lib/contact-actions";

const initialState: ContactState = { status: "idle", message: "" };

/**
 * Contact Us form, wired to the sendContactMessage Server Action.
 * useActionState = "post the form, get the result back" without a page reload,
 * like the Newsletter form on the homepage.
 */
export default function ContactForm() {
  const [state, formAction, pending] = useActionState(sendContactMessage, initialState);

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <p className="font-semibold">Message sent</p>
        <p className="mt-1 text-sm">{state.message}</p>
      </div>
    );
  }

  const error = (field: ContactField) => state.errors?.[field];
  const value = (field: ContactField) => state.values?.[field] ?? "";

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}
        </p>
      )}

      <Field id="contact-name" label="Name" error={error("name")}>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          maxLength={100}
          defaultValue={value("name")}
          aria-invalid={!!error("name")}
          aria-describedby={error("name") ? "contact-name-error" : undefined}
          className={inputClass(!!error("name"))}
        />
      </Field>

      <Field id="contact-email" label="Email" error={error("email")}>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={value("email")}
          aria-invalid={!!error("email")}
          aria-describedby={error("email") ? "contact-email-error" : undefined}
          className={inputClass(!!error("email"))}
        />
      </Field>

      <Field id="contact-telephone" label="Phone" optional error={error("telephone")}>
        <input
          id="contact-telephone"
          name="telephone"
          type="tel"
          autoComplete="tel"
          defaultValue={value("telephone")}
          aria-invalid={!!error("telephone")}
          aria-describedby={error("telephone") ? "contact-telephone-error" : undefined}
          className={inputClass(!!error("telephone"))}
        />
      </Field>

      <Field id="contact-comment" label="Message" error={error("comment")} hint="Order number, size, colour: anything that helps us help you.">
        <textarea
          id="contact-comment"
          name="comment"
          required
          rows={6}
          maxLength={2000}
          defaultValue={value("comment")}
          aria-invalid={!!error("comment")}
          aria-describedby={error("comment") ? "contact-comment-error" : "contact-comment-hint"}
          className={`${inputClass(!!error("comment"))} resize-y`}
        />
      </Field>

      {/* Spam trap: hidden from people (and screen readers), bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-stone-900 px-8 py-4 text-base font-semibold text-white transition hover:bg-stone-700 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  optional = false,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-stone-900">
        {label} {optional && <span className="font-normal text-stone-500">(optional)</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function inputClass(invalid: boolean) {
  return `block w-full rounded-xl border px-4 py-3 text-sm text-stone-900 focus:outline-none focus:ring-2 ${
    invalid
      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
      : "border-stone-300 focus:border-stone-900 focus:ring-stone-200"
  }`;
}
