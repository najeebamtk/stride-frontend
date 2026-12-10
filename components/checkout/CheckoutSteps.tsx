"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  placeOrder,
  saveShippingAddress,
  saveShippingMethod,
  type CheckoutFormState,
} from "@/lib/checkout-actions";
import { formatPrice } from "@/lib/format";
import type { AddressDefaults, CartAddress, CheckoutCart, Country } from "@/lib/types";
import GiftIcon from "@/components/ui/GiftIcon";
import GiftOptionsForm, { giftSummary, hasChosenGiftOptions } from "./GiftOptionsForm";

/**
 * The checkout steps.
 *
 *   Bag with shoes:        1 Shipping address → 2 Delivery → 3 Gift options → 4 Payment
 *   Bag with only gift     1 Billing details → 2 Payment
 *   cards (nothing ships):
 *
 * FRONTEND: which step is open is worked out from the cart Magento sent us:
 *   no address yet                 → step 1
 *   address but no delivery method → step 2
 *   both                           → gift options (once), then payment
 * Finished steps collapse to a one-line summary with an "Edit" button.
 * Nothing is kept only in the browser: every "Continue" saves to Magento.
 */

type Step = "address" | "shipping" | "gift" | "payment";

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
  const isVirtual = cart.is_virtual;
  const address = cart.shipping_addresses[0];
  const method = address?.selected_shipping_method;
  const gift = cart.codilar_gift_options;
  const giftStepShown = !isVirtual && !!gift;

  const hasAddress = isVirtual ? !!cart.billing_address : !!address;
  const progress: Exclude<Step, "gift"> = !hasAddress ? "address" : !isVirtual && !method ? "shipping" : "payment";

  // The gift step is optional: it opens once after delivery; "Continue" or "Skip" moves on.
  // If the cart already has gift choices (e.g. after a page reload) it starts collapsed.
  const [giftConfirmed, setGiftConfirmed] = useState(() => hasChosenGiftOptions(cart));
  const [editing, setEditing] = useState<Step | null>(null);

  const natural: Step = progress === "payment" && giftStepShown && !giftConfirmed ? "gift" : progress;
  const active = editing ?? natural;
  const reached = (step: Step) => order(step) < order(natural);
  const done = (step: Step) => reached(step) && active !== step;

  const n = (step: Step) => (isVirtual ? { address: 1, shipping: 0, gift: 0, payment: 2 }[step] : order(step) + 1);

  return (
    <div className="space-y-4">
      <Section
        number={n("address")}
        title={isVirtual ? "Billing details" : gift?.ship_as_gift ? "Shipping (to the recipient)" : "Shipping address"}
        open={active === "address"}
        done={done("address")}
        onEdit={() => setEditing("address")}
        summary={<AddressSummary cart={cart} signedIn={signedIn} />}
      >
        {isVirtual && (
          <p className="mb-5 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600">
            Your bag only has gift cards: they&apos;re emailed, so there&apos;s nothing to ship. We just need your billing details.
          </p>
        )}
        <AddressForm
          isVirtual={isVirtual}
          signedIn={signedIn}
          countries={countries}
          defaults={defaults}
          initial={addressValues(cart, defaults)}
          initialShipAsGift={!!gift?.ship_as_gift}
          onSaved={() => setEditing(null)}
        />
      </Section>

      {!isVirtual && (
        <Section
          number={n("shipping")}
          title="Delivery method"
          open={active === "shipping"}
          done={done("shipping")}
          onEdit={() => setEditing("shipping")}
          summary={method && `${method.carrier_title} · ${formatAmount(method.amount)}`}
        >
          {address && <ShippingMethodForm cart={cart} onSaved={() => setEditing(null)} />}
        </Section>
      )}

      {giftStepShown && gift && (
        <Section
          number={n("gift")}
          title="Gift options"
          optional
          open={active === "gift"}
          done={done("gift")}
          onEdit={() => setEditing("gift")}
          summary={giftSummary(cart)}
        >
          <GiftOptionsForm
            cart={cart}
            options={gift}
            onDone={() => {
              setGiftConfirmed(true);
              setEditing(null);
            }}
          />
        </Section>
      )}

      <Section number={n("payment")} title="Payment" open={active === "payment"} done={false}>
        <PaymentForm cart={cart} />
      </Section>
    </div>
  );
}

function order(step: Step) {
  return { address: 0, shipping: 1, gift: 2, payment: 3 }[step];
}

function formatAmount(amount: { value: number; currency: string }) {
  return amount.value === 0 ? "Free" : formatPrice(amount);
}

function addressLine(a: CartAddress) {
  return (
    <>
      {a.firstname} {a.lastname}, {a.street.join(", ")}, {a.city}
      {a.region?.label ? `, ${a.region.label}` : ""} {a.postcode}, {a.country.label}
    </>
  );
}

function AddressSummary({ cart, signedIn }: { cart: CheckoutCart; signedIn: boolean }) {
  const shipping = cart.shipping_addresses[0];
  const billing = cart.billing_address;
  const main = cart.is_virtual ? billing : shipping;
  if (!main) return null;
  const separateBilling = !cart.is_virtual && billing && shipping && !sameAddress(billing, shipping);

  return (
    <>
      {cart.codilar_gift_options?.ship_as_gift && !cart.is_virtual && (
        <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-hover">
          <GiftIcon className="h-3 w-3" /> Shipping as a gift
        </span>
      )}
      <span className="block">{addressLine(main)}</span>
      {separateBilling && <span className="block text-stone-500">Billing: {addressLine(billing)}</span>}
      {cart.email && !signedIn && <span className="block">{cart.email}</span>}
    </>
  );
}

function sameAddress(a: CartAddress, b: CartAddress) {
  return (
    a.firstname === b.firstname &&
    a.lastname === b.lastname &&
    a.street.join("|") === b.street.join("|") &&
    a.city === b.city &&
    a.postcode === b.postcode &&
    a.country.code === b.country.code
  );
}

/* ------------------------------------------------------------------ */
/* Section shell                                                       */
/* ------------------------------------------------------------------ */

function Section({
  number,
  title,
  open,
  done,
  optional,
  summary,
  onEdit,
  children,
}: {
  number: number;
  title: string;
  open: boolean;
  done: boolean;
  optional?: boolean;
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
            <h2 className={`font-semibold ${open || done ? "" : "text-stone-400"}`}>
              {title}
              {optional && <span className="ml-2 text-xs font-normal text-stone-400">Optional</span>}
            </h2>
            {done && summary && <div className="mt-1 text-sm text-stone-600">{summary}</div>}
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
/* Step 1: address(es)                                                 */
/* ------------------------------------------------------------------ */

const ADDRESS_KEYS = ["firstname", "lastname", "street1", "street2", "city", "country_code", "region_id", "region", "postcode", "telephone"] as const;

function fromCartAddress(a: CartAddress): Record<string, string> {
  return {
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

function fromDefaults(d: AddressDefaults): Record<string, string> {
  return {
    firstname: d.firstname ?? "",
    lastname: d.lastname ?? "",
    street1: d.street1 ?? "",
    street2: d.street2 ?? "",
    city: d.city ?? "",
    country_code: d.country_code ?? "",
    region_id: d.region_id ? String(d.region_id) : "",
    region: d.region ?? "",
    postcode: d.postcode ?? "",
    telephone: d.telephone ?? "",
  };
}

const prefixed = (values: Record<string, string>, prefix: string) =>
  Object.fromEntries(Object.entries(values).map(([k, v]) => [prefix + k, v]));

/**
 * What's already on the cart wins; otherwise the customer's saved address.
 * Billing fields are prefixed "billing_".
 */
function addressValues(cart: CheckoutCart, defaults: AddressDefaults): Record<string, string> {
  const shipping = cart.shipping_addresses[0];
  const billing = cart.billing_address;
  const main = cart.is_virtual ? billing : shipping;
  const separateBilling = !cart.is_virtual && billing && shipping && !sameAddress(billing, shipping);

  return {
    email: cart.email ?? defaults.email ?? "",
    ...(main ? fromCartAddress(main) : fromDefaults(defaults)),
    ...prefixed(separateBilling ? fromCartAddress(billing) : fromDefaults(defaults), "billing_"),
    billing_same: separateBilling ? "off" : "on",
  };
}

const initialState: CheckoutFormState = {};

function AddressForm({
  isVirtual,
  signedIn,
  countries,
  defaults,
  initial,
  initialShipAsGift,
  onSaved,
}: {
  isVirtual: boolean;
  signedIn: boolean;
  countries: Country[];
  defaults: AddressDefaults;
  initial: Record<string, string>;
  initialShipAsGift: boolean;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveShippingAddress, initialState);
  const typed = state.values;
  const formRef = useRef<HTMLFormElement>(null);

  const [shipAsGift, setShipAsGift] = useState(typed ? typed.ship_as_gift === "on" : initialShipAsGift);
  const [billingSame, setBillingSame] = useState(
    typed ? typed.billing_same !== "off" : initial.billing_same !== "off" && !initialShipAsGift,
  );
  // Starting values for the two address blocks. Changing them (with a new key) refills the inputs.
  const [mainValues, setMainValues] = useState<Record<string, string>>(typed ?? initial);
  const [billingValues, setBillingValues] = useState<Record<string, string>>(
    Object.fromEntries(ADDRESS_KEYS.map((k) => [k, (typed ?? initial)[`billing_${k}`] ?? ""])),
  );
  const [refillKey, setRefillKey] = useState(0);

  // After a failed submit, show what the shopper typed (React's "adjust state when a prop changes" pattern).
  const [shownValues, setShownValues] = useState(typed);
  if (typed !== shownValues) {
    setShownValues(typed);
    if (typed) {
      setMainValues(typed);
      setBillingValues(Object.fromEntries(ADDRESS_KEYS.map((k) => [k, typed[`billing_${k}`] ?? ""])));
      setShipAsGift(typed.ship_as_gift === "on");
      setBillingSame(typed.billing_same !== "off");
    }
  }

  useEffect(() => {
    if (state.ok) onSaved();
  }, [state, onSaved]);

  /**
   * "This is a gift" switched on: the address above becomes the RECIPIENT's.
   * If it still holds the customer's own saved address, move that down to billing
   * and clear the recipient fields, so nobody ships a gift to themselves by mistake.
   */
  function toggleShipAsGift(on: boolean) {
    setShipAsGift(on);
    if (!on) {
      setBillingSame(true);
      return;
    }
    setBillingSame(false);
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const current = Object.fromEntries(ADDRESS_KEYS.map((k) => [k, String(data.get(k) ?? "")]));
    const own = fromDefaults(defaults);
    const isOwnAddress = !!own.street1 && current.street1 === own.street1 && current.postcode === own.postcode;
    const email = String(data.get("email") ?? mainValues.email ?? "");
    if (isOwnAddress) {
      setBillingValues(current);
      setMainValues({ email, country_code: current.country_code });
    } else {
      setMainValues({ ...current, email });
      if (!billingValues.street1) setBillingValues(own.street1 ? own : current);
    }
    setRefillKey((k) => k + 1);
  }

  return (
    // key: re-apply typed values after a failed submit (React resets uncontrolled inputs)
    <form ref={formRef} action={formAction} className="space-y-5" key={JSON.stringify(state.values ?? null)}>
      {!signedIn && (
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={mainValues.email} hint="For your order confirmation." />
      )}

      {!isVirtual && (
        <label
          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition ${
            shipAsGift ? "border-accent bg-accent-soft" : "border-stone-200 hover:border-stone-400"
          }`}
        >
          <input
            type="checkbox"
            name="ship_as_gift"
            checked={shipAsGift}
            onChange={(e) => toggleShipAsGift(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-stone-900"
          />
          <span className="text-sm">
            <span className="flex items-center gap-1.5 font-semibold text-stone-900">
              <GiftIcon className="h-4 w-4" /> This order is a gift: ship it to someone else
            </span>
            <span className="mt-0.5 block text-xs text-stone-500">
              Enter their address below. Your own address is used for billing. Add wrapping and a message in a later step.
            </span>
          </span>
        </label>
      )}

      {shipAsGift && <h3 className="pt-1 text-sm font-semibold uppercase tracking-wide text-stone-500">Recipient&apos;s address</h3>}
      <AddressFields key={`main-${refillKey}`} prefix="" countries={countries} values={mainValues} />

      {signedIn && (
        <label className="flex items-center gap-3 text-sm text-stone-700">
          <input type="checkbox" name="save_in_address_book" defaultChecked={!shipAsGift} key={`save-${shipAsGift}`} className="h-4 w-4 accent-stone-900" />
          {shipAsGift ? "Save the recipient's address to my account" : "Save this address to my account"}
        </label>
      )}

      {!isVirtual && (
        <div className="space-y-4 border-t border-stone-200 pt-5">
          <input type="hidden" name="billing_same" value={billingSame ? "on" : "off"} />
          {shipAsGift ? (
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Your billing address</h3>
          ) : (
            <label className="flex items-center gap-3 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={billingSame}
                onChange={(e) => setBillingSame(e.target.checked)}
                className="h-4 w-4 accent-stone-900"
              />
              Billing address is the same as shipping
            </label>
          )}
          {!billingSame && <AddressFields key={`billing-${refillKey}`} prefix="billing_" countries={countries} values={billingValues} />}
        </div>
      )}

      <ErrorBox message={state.error} />
      <PrimaryButton
        pending={pending}
        label={isVirtual ? "Continue to payment" : "Continue to delivery"}
        pendingLabel="Saving…"
      />
    </form>
  );
}

/** Name, street, city, country/state, postcode, phone. `prefix` keeps billing fields apart. */
function AddressFields({
  prefix,
  countries,
  values,
}: {
  prefix: "" | "billing_";
  countries: Country[];
  values: Record<string, string>;
}) {
  // Default country: saved value → India → United States → first allowed.
  const fallbackCountry =
    countries.find((c) => c.id === "IN")?.id ?? countries.find((c) => c.id === "US")?.id ?? countries[0]?.id ?? "";
  const [countryCode, setCountryCode] = useState(values.country_code || fallbackCountry);
  const regions = countries.find((c) => c.id === countryCode)?.available_regions ?? [];
  const name = (n: string) => prefix + n;
  const billing = prefix === "billing_";

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name={name("firstname")} autoComplete={billing ? "billing given-name" : "given-name"} defaultValue={values.firstname} />
        <Field label="Last name" name={name("lastname")} autoComplete={billing ? "billing family-name" : "family-name"} defaultValue={values.lastname} />
      </div>
      <Field label="Street address" name={name("street1")} autoComplete={billing ? "billing address-line1" : "address-line1"} defaultValue={values.street1} />
      <Field
        label="Apartment, suite, etc. (optional)"
        name={name("street2")}
        autoComplete={billing ? "billing address-line2" : "address-line2"}
        defaultValue={values.street2}
        required={false}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="City" name={name("city")} autoComplete={billing ? "billing address-level2" : "address-level2"} defaultValue={values.city} />
        <Field label="Postal code" name={name("postcode")} autoComplete={billing ? "billing postal-code" : "postal-code"} defaultValue={values.postcode} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor={`field-${name("country_code")}`}>Country</Label>
          <select
            id={`field-${name("country_code")}`}
            name={name("country_code")}
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            autoComplete={billing ? "billing country" : "country"}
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
            <Label htmlFor={`field-${name("region_id")}`}>State / Province</Label>
            <select
              id={`field-${name("region_id")}`}
              name={name("region_id")}
              defaultValue={countryCode === values.country_code ? values.region_id : ""}
              required
              autoComplete={billing ? "billing address-level1" : "address-level1"}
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
          <Field
            label="State / Province (optional)"
            name={name("region")}
            autoComplete={billing ? "billing address-level1" : "address-level1"}
            defaultValue={values.region}
            required={false}
          />
        )}
      </div>
      <Field
        label="Phone"
        name={name("telephone")}
        type="tel"
        autoComplete={billing ? "billing tel" : "tel"}
        defaultValue={values.telephone}
        hint={billing ? undefined : "In case the courier needs to reach the recipient."}
      />
    </div>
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
      <PrimaryButton pending={pending} label="Continue" pendingLabel="Saving…" onClick={handleContinue} type="button" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Last step: payment + place order                                    */
/* ------------------------------------------------------------------ */

function PaymentForm({ cart }: { cart: CheckoutCart }) {
  const [state, formAction, pending] = useActionState(placeOrder, initialState);
  const methods = cart.available_payment_methods;
  const preselected =
    methods.find((m) => m.code === cart.selected_payment_method?.code)?.code || methods[0]?.code || "";
  const total = cart.prices.grand_total;
  const paidByGiftCard = cart.codilar_gift_options?.gift_card?.applied_amount;
  const coveredByGiftCard = !!paidByGiftCard && paidByGiftCard.value > 0 && total?.value === 0;
  const billing = cart.billing_address;
  const shipping = cart.shipping_addresses[0];

  if (methods.length === 0) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
        No payment methods are available. (In Magento admin: Stores → Configuration → Sales → Payment Methods.)
      </p>
    );
  }

  return (
    // key: when the gift card changes the total, Magento may offer different methods (e.g. "free").
    <form action={formAction} className="space-y-3" key={methods.map((m) => m.code).join(",")}>
      {coveredByGiftCard && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <GiftIcon className="h-4 w-4 shrink-0" />
          Your gift card covers the whole order ({formatPrice(paidByGiftCard)}). Nothing more to pay.
        </p>
      )}
      {methods.map((m) => (
        <label
          key={m.code}
          className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 px-4 py-3.5 text-sm has-[:checked]:border-stone-900 has-[:checked]:bg-stone-50"
        >
          <input type="radio" name="payment_method" value={m.code} defaultChecked={m.code === preselected} className="h-4 w-4 accent-stone-900" />
          <span className="font-medium">{m.title}</span>
        </label>
      ))}
      <p className="pt-1 text-xs text-stone-500">
        {billing && (cart.is_virtual || !shipping || !sameAddress(billing, shipping)) ? (
          <>Billing address: {addressLine(billing)}</>
        ) : (
          "Billing address: same as shipping address."
        )}
      </p>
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
