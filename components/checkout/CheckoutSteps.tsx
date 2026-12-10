"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import {
  placeOrder,
  saveShippingAddress,
  saveShippingMethod,
  type CheckoutFormState,
} from "@/lib/checkout-actions";
import { formatPrice } from "@/lib/format";
import type { AddressDefaults, CheckoutCart, Country } from "@/lib/types";

/**
 * The three checkout steps (shipping address → delivery → payment).
 *
 * FRONTEND: which step is open is worked out from the cart Magento sent us:
 *   no shipping address yet       → step 1
 *   address but no delivery method → step 2
 *   both                           → step 3
 * Finished steps collapse to a one-line summary with an "Edit" button.
 * Nothing is kept only in the browser: every "Continue" saves to Magento.
 */

type Step = "address" | "shipping" | "payment";

export default function CheckoutSteps({
  cart,
  signedIn,
  countries,
  defaults,
}: {
  cart: CheckoutCart;
  signedIn: boolean;
  countries: Country[];
  defaults: AddressDefaults;
}) {
  const address = cart.shipping_addresses[0];
  const method = address?.selected_shipping_method;
  const progress: Step = !address ? "address" : !method ? "shipping" : "payment";

  // The shopper can re-open a finished step with "Edit".
  const [editing, setEditing] = useState<Step | null>(null);
  const active = editing ?? progress;
  const done = (step: Step) => order(step) < order(progress) && active !== step;

  return (
    <div className="space-y-4">
      <Section
        number={1}
        title="Shipping address"
        open={active === "address"}
        done={done("address")}
        onEdit={() => setEditing("address")}
        summary={
          address && (
            <>
              {address.firstname} {address.lastname}, {address.street.join(", ")}, {address.city}
              {address.region?.label ? `, ${address.region.label}` : ""} {address.postcode}, {address.country.label}
              {cart.email && !signedIn && <span className="block">{cart.email}</span>}
            </>
          )
        }
      >
        <AddressForm
          signedIn={signedIn}
          countries={countries}
          initial={addressValues(cart, defaults)}
          onSaved={() => setEditing(null)}
        />
      </Section>

      <Section
        number={2}
        title="Delivery method"
        open={active === "shipping"}
        done={done("shipping")}
        onEdit={() => setEditing("shipping")}
        summary={method && `${method.carrier_title} · ${formatAmount(method.amount)}`}
      >
        {address && <ShippingMethodForm cart={cart} onSaved={() => setEditing(null)} />}
      </Section>

      <Section number={3} title="Payment" open={active === "payment"} done={false}>
        <PaymentForm cart={cart} />
      </Section>
    </div>
  );
}

function order(step: Step) {
  return { address: 0, shipping: 1, payment: 2 }[step];
}

function formatAmount(amount: { value: number; currency: string }) {
  return amount.value === 0 ? "Free" : formatPrice(amount);
}

/* ------------------------------------------------------------------ */
/* Section shell                                                       */
/* ------------------------------------------------------------------ */

function Section({
  number,
  title,
  open,
  done,
  summary,
  onEdit,
  children,
}: {
  number: number;
  title: string;
  open: boolean;
  done: boolean;
  summary?: ReactNode;
  onEdit?: () => void;
  children: ReactNode;
}) {
  return (
    <section className={`rounded-2xl border p-6 ${open ? "border-stone-900" : "border-stone-200"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              done ? "bg-emerald-600 text-white" : open ? "bg-stone-900 text-white" : "bg-stone-200 text-stone-500"
            }`}
          >
            {done ? "✓" : number}
          </span>
          <div>
            <h2 className={`font-semibold ${open || done ? "" : "text-stone-400"}`}>{title}</h2>
            {done && summary && <p className="mt-1 text-sm text-stone-600">{summary}</p>}
          </div>
        </div>
        {done && onEdit && (
          <button type="button" onClick={onEdit} className="text-sm font-semibold underline underline-offset-2">
            Edit
          </button>
        )}
      </div>
      {open && <div className="mt-6">{children}</div>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Step 1: address                                                     */
/* ------------------------------------------------------------------ */

/** What's already on the cart wins; otherwise the customer's saved address. */
function addressValues(cart: CheckoutCart, defaults: AddressDefaults): Record<string, string> {
  const a = cart.shipping_addresses[0];
  if (a) {
    return {
      email: cart.email ?? defaults.email ?? "",
      firstname: a.firstname,
      lastname: a.lastname,
      street1: a.street[0] ?? "",
      street2: a.street[1] ?? "",
      city: a.city,
      country_code: a.country.code,
      region_id: a.region?.region_id ? String(a.region.region_id) : "",
      region: a.region?.label ?? "",
      postcode: a.postcode ?? "",
      telephone: a.telephone ?? "",
    };
  }
  return {
    email: cart.email ?? defaults.email ?? "",
    firstname: defaults.firstname ?? "",
    lastname: defaults.lastname ?? "",
    street1: defaults.street1 ?? "",
    street2: defaults.street2 ?? "",
    city: defaults.city ?? "",
    country_code: defaults.country_code ?? "",
    region_id: defaults.region_id ? String(defaults.region_id) : "",
    region: defaults.region ?? "",
    postcode: defaults.postcode ?? "",
    telephone: defaults.telephone ?? "",
  };
}

const initialState: CheckoutFormState = {};

function AddressForm({
  signedIn,
  countries,
  initial,
  onSaved,
}: {
  signedIn: boolean;
  countries: Country[];
  initial: Record<string, string>;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveShippingAddress, initialState);
  const v = state.values ?? initial;

  // Default country: saved value → India → United States → first allowed.
  const fallbackCountry =
    countries.find((c) => c.id === "IN")?.id ?? countries.find((c) => c.id === "US")?.id ?? countries[0]?.id ?? "";
  const [countryCode, setCountryCode] = useState(v.country_code || fallbackCountry);
  const regions = countries.find((c) => c.id === countryCode)?.available_regions ?? [];

  useEffect(() => {
    if (state.ok) onSaved();
  }, [state, onSaved]);

  return (
    // key: re-apply typed values after a failed submit (React resets uncontrolled inputs)
    <form action={formAction} className="space-y-5" key={JSON.stringify(state.values ?? null)}>
      {!signedIn && (
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} hint="For your order confirmation." />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstname" autoComplete="given-name" defaultValue={v.firstname} />
        <Field label="Last name" name="lastname" autoComplete="family-name" defaultValue={v.lastname} />
      </div>
      <Field label="Street address" name="street1" autoComplete="address-line1" defaultValue={v.street1} />
      <Field label="Apartment, suite, etc. (optional)" name="street2" autoComplete="address-line2" defaultValue={v.street2} required={false} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="City" name="city" autoComplete="address-level2" defaultValue={v.city} />
        <Field label="Postal code" name="postcode" autoComplete="postal-code" defaultValue={v.postcode} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="field-country_code">Country</Label>
          <select
            id="field-country_code"
            name="country_code"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            autoComplete="country"
            className={inputClass}
          >
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name_english}
              </option>
            ))}
          </select>
        </div>
        {regions.length > 0 ? (
          <div>
            <Label htmlFor="field-region_id">State / Province</Label>
            <select
              id="field-region_id"
              name="region_id"
              defaultValue={countryCode === v.country_code ? v.region_id : ""}
              required
              autoComplete="address-level1"
              className={inputClass}
              key={countryCode}
            >
              <option value="" disabled>
                Select…
              </option>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <Field label="State / Province (optional)" name="region" autoComplete="address-level1" defaultValue={v.region} required={false} />
        )}
      </div>
      <Field label="Phone" name="telephone" type="tel" autoComplete="tel" defaultValue={v.telephone} hint="In case the courier needs to reach you." />
      {signedIn && (
        <label className="flex items-center gap-3 text-sm text-stone-700">
          <input type="checkbox" name="save_in_address_book" defaultChecked className="h-4 w-4 accent-stone-900" />
          Save this address to my account
        </label>
      )}

      <ErrorBox message={state.error} />
      <PrimaryButton pending={pending} label="Continue to delivery" pendingLabel="Saving…" />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Step 2: delivery method                                             */
/* ------------------------------------------------------------------ */

function ShippingMethodForm({ cart, onSaved }: { cart: CheckoutCart; onSaved: () => void }) {
  const address = cart.shipping_addresses[0];
  const methods = address.available_shipping_methods.filter((m) => m.available);
  const selected = address.selected_shipping_method;
  const key = (m: { carrier_code: string; method_code: string }) => `${m.carrier_code}__${m.method_code}`;

  const [choice, setChoice] = useState(selected ? key(selected) : methods[0] ? key(methods[0]) : "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (methods.length === 0) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Sorry, we can&apos;t deliver to this address yet. Please check the address, or contact us.
      </p>
    );
  }

  function handleContinue() {
    const [carrier, method] = choice.split("__");
    setError("");
    startTransition(async () => {
      const res = await saveShippingMethod(carrier, method);
      if (res.ok) onSaved();
      else setError(res.message);
    });
  }

  return (
    <div className="space-y-3">
      {methods.map((m) => (
        <label
          key={key(m)}
          className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3.5 ${
            choice === key(m) ? "border-stone-900 bg-stone-50" : "border-stone-200 hover:border-stone-400"
          }`}
        >
          <span className="flex items-center gap-3">
            <input
              type="radio"
              name="shipping_method"
              value={key(m)}
              checked={choice === key(m)}
              onChange={() => setChoice(key(m))}
              className="h-4 w-4 accent-stone-900"
            />
            <span className="text-sm">
              <span className="font-medium">{m.carrier_title}</span>
              <span className="block text-xs text-stone-500">{m.method_title}</span>
            </span>
          </span>
          <span className="text-sm font-semibold">{formatAmount(m.amount)}</span>
        </label>
      ))}
      <ErrorBox message={error} />
      <PrimaryButton pending={pending} label="Continue to payment" pendingLabel="Saving…" onClick={handleContinue} type="button" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step 3: payment + place order                                       */
/* ------------------------------------------------------------------ */

function PaymentForm({ cart }: { cart: CheckoutCart }) {
  const [state, formAction, pending] = useActionState(placeOrder, initialState);
  const methods = cart.available_payment_methods;
  const preselected = cart.selected_payment_method?.code || methods[0]?.code || "";
  const total = cart.prices.grand_total;

  if (methods.length === 0) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
        No payment methods are available. (In Magento admin: Stores → Configuration → Sales → Payment Methods.)
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      {methods.map((m) => (
        <label
          key={m.code}
          className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 px-4 py-3.5 text-sm has-[:checked]:border-stone-900 has-[:checked]:bg-stone-50"
        >
          <input type="radio" name="payment_method" value={m.code} defaultChecked={m.code === preselected} className="h-4 w-4 accent-stone-900" />
          <span className="font-medium">{m.title}</span>
        </label>
      ))}
      <p className="pt-1 text-xs text-stone-500">Billing address: same as shipping address.</p>
      <ErrorBox message={state.error} />
      <PrimaryButton
        pending={pending}
        label={`Place order${total ? ` · ${formatPrice(total)}` : ""}`}
        pendingLabel="Placing your order…"
      />
      <p className="text-center text-xs text-stone-500">
        By placing your order you agree to our terms. You&apos;ll get a confirmation email.
      </p>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

const inputClass =
  "mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900";

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-stone-800">
      {children}
    </label>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  hint,
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
}) {
  const id = `field-${name}`;
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={inputClass}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-stone-500">
          {hint}
        </p>
      )}
    </div>
  );
}

function ErrorBox({ message }: { message?: string }) {
  return (
    <p role="alert" aria-live="polite" className={message ? "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" : "sr-only"}>
      {message ?? ""}
    </p>
  );
}

function PrimaryButton({
  pending,
  label,
  pendingLabel,
  onClick,
  type = "submit",
}: {
  pending: boolean;
  label: string;
  pendingLabel: string;
  onClick?: () => void;
  type?: "submit" | "button";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={pending}
      className="w-full rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}
