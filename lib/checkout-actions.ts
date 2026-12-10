"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { resolveCart } from "./cart-ref";
import { magentoQuery } from "./magento";
import { clearGuestCartId } from "./session";

/**
 * Checkout Server Actions: the "backend" of the checkout page.
 *
 * Magento's GraphQL checkout is the same sequence Luma's one-page checkout runs:
 *
 *   Step 1  Addresses         setGuestEmailOnCart (guests only)
 *                             setShippingAddressesOnCart (skipped when only gift cards: nothing to ship)
 *                             setBillingAddressOnCart (same as shipping, or the buyer's own)
 *   Step 2  Delivery method   setShippingMethodsOnCart
 *   Step 3  Gift options      setCodilarGiftOptionsOnCart (gift-actions.ts; optional)
 *   Step 4  Payment           setPaymentMethodOnCart
 *                             placeOrder → quote becomes a sales order
 *
 * Every answer is stored on the cart (quote) in Magento, not in the browser.
 * After each step we call refresh(): the checkout page re-reads the cart and
 * the next step opens. Magento stays the single source of truth.
 */

export type CheckoutFormState = {
  ok?: boolean;
  error?: string;
  /** Typed values sent back after an error so the form isn't wiped. */
  values?: Record<string, string>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/** Strip our "Magento GraphQL error:" prefix so shoppers see Magento's own message. */
function magentoMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  return error.message.replace(/^Magento GraphQL error: /, "") || fallback;
}

/* ------------------------------------------------------------------ */
/* Step 1: contact + addresses                                         */
/* ------------------------------------------------------------------ */

const ADDRESS_FIELDS = ["firstname", "lastname", "street1", "street2", "city", "country_code", "region_id", "region", "postcode", "telephone"] as const;
type AddressField = (typeof ADDRESS_FIELDS)[number];

const REQUIRED_ADDRESS: [AddressField, string][] = [
  ["firstname", "first name"],
  ["lastname", "last name"],
  ["street1", "street address"],
  ["city", "city"],
  ["country_code", "country"],
  ["postcode", "postal code"],
  ["telephone", "phone number"],
];

/** Reads one address from the form. prefix "" = main address, "billing_" = billing address. */
function readAddress(formData: FormData, prefix: string): Record<AddressField, string> {
  return Object.fromEntries(ADDRESS_FIELDS.map((name) => [name, field(formData, prefix + name)])) as Record<AddressField, string>;
}

function missingFields(address: Record<AddressField, string>) {
  return REQUIRED_ADDRESS.filter(([key]) => !address[key]).map(([, label]) => label);
}

/** Form values → Magento's CartAddressInput. */
function toCartAddress(values: Record<AddressField, string>, saveInAddressBook: boolean) {
  return {
    firstname: values.firstname,
    lastname: values.lastname,
    street: [values.street1, values.street2].filter(Boolean),
    city: values.city,
    country_code: values.country_code,
    postcode: values.postcode,
    telephone: values.telephone,
    // Countries with a state list (US, IN…) send region_id; others send free text.
    ...(values.region_id ? { region_id: Number(values.region_id) } : { region: values.region }),
    save_in_address_book: saveInAddressBook,
  };
}

/**
 * Step 1. Saves, depending on the cart:
 *   - normal bag:        shipping address + billing address (same, or a different one)
 *   - "ship as a gift":  the RECIPIENT's address for shipping + the buyer's own billing address
 *   - only gift cards:   nothing to ship (virtual cart) → just the billing address
 */
export async function saveShippingAddress(
  _prev: CheckoutFormState,
  formData: FormData,
): Promise<CheckoutFormState> {
  const main = readAddress(formData, "");
  const billing = readAddress(formData, "billing_");
  const email = field(formData, "email");
  const shipAsGift = formData.get("ship_as_gift") === "on";
  const billingSame = !shipAsGift && formData.get("billing_same") !== "off";
  const saveInAddressBook = formData.get("save_in_address_book") === "on";

  // Typed values go back to the form if something is wrong, so nothing is lost.
  const values: Record<string, string> = {
    email,
    ...main,
    ...Object.fromEntries(Object.entries(billing).map(([k, v]) => [`billing_${k}`, v])),
    ship_as_gift: shipAsGift ? "on" : "",
    billing_same: billingSame ? "on" : "off",
  };

  const missing = missingFields(main);
  if (missing.length) {
    const whose = shipAsGift ? "the recipient's" : "your";
    return { error: `Please enter ${whose} ${missing.join(", ")}.`, values };
  }

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { error: "Your bag is empty.", values };

    // Guests: Magento needs an email to send the order confirmation to.
    if (!cart.token) {
      if (!EMAIL_PATTERN.test(email)) return { error: "Please enter a valid email address.", values };
      await magentoQuery(
        `mutation SetGuestEmail($cartId: String!, $email: String!) {
          setGuestEmailOnCart(input: { cart_id: $cartId, email: $email }) { cart { email } }
        }`,
        { cartId: cart.cartId, email },
      );
    }

    const { cart: info } = await magentoQuery<{ cart: { is_virtual: boolean } }>(
      `query CartIsVirtual($cartId: String!) { cart(cart_id: $cartId) { is_virtual } }`,
      { cartId: cart.cartId },
      { token: cart.token },
    );

    // Only customers have an address book.
    const canSave = !!cart.token && saveInAddressBook;

    if (info.is_virtual) {
      // Nothing to ship (only gift cards): the address is the billing address.
      await setBilling(cart.cartId, cart.token, { address: toCartAddress(main, canSave) });
    } else {
      if (!billingSame) {
        const missingBilling = missingFields(billing);
        if (missingBilling.length) return { error: `Please enter your billing ${missingBilling.join(", ")}.`, values };
      }

      await magentoQuery(
        `mutation SetShippingAddress($cartId: String!, $address: CartAddressInput!) {
          setShippingAddressesOnCart(input: {
            cart_id: $cartId
            shipping_addresses: [{ address: $address }]
          }) {
            cart { shipping_addresses { city } }
          }
        }`,
        { cartId: cart.cartId, address: toCartAddress(main, canSave) },
        { token: cart.token },
      );

      await setBilling(
        cart.cartId,
        cart.token,
        billingSame ? { same_as_shipping: true } : { address: toCartAddress(billing, false) },
      );

      // Remember "ship as a gift" on the order (Codilar_Gifting), so the warehouse knows.
      await magentoQuery(
        `mutation SetShipAsGift($cartId: String!, $shipAsGift: Boolean!) {
          setCodilarGiftOptionsOnCart(input: { cart_id: $cartId, ship_as_gift: $shipAsGift }) { cart { id } }
        }`,
        { cartId: cart.cartId, shipAsGift },
        { token: cart.token },
      );
    }

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[checkout] saveShippingAddress failed:", error instanceof Error ? error.message : error);
    return { error: magentoMessage(error, "Couldn't save your address. Please try again."), values };
  }
}

async function setBilling(cartId: string, token: string | undefined, billingAddress: Record<string, unknown>) {
  await magentoQuery(
    `mutation SetBillingAddress($cartId: String!, $billing: BillingAddressInput!) {
      setBillingAddressOnCart(input: { cart_id: $cartId, billing_address: $billing }) {
        cart { billing_address { city } }
      }
    }`,
    { cartId, billing: billingAddress },
    { token },
  );
}

/* ------------------------------------------------------------------ */
/* Step 2: delivery method                                             */
/* ------------------------------------------------------------------ */

export async function saveShippingMethod(
  carrierCode: string,
  methodCode: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!carrierCode || !methodCode) return { ok: false, message: "Please choose a delivery method." };

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    await magentoQuery(
      `mutation SetShippingMethod($cartId: String!, $carrier: String!, $method: String!) {
        setShippingMethodsOnCart(input: {
          cart_id: $cartId
          shipping_methods: [{ carrier_code: $carrier, method_code: $method }]
        }) {
          cart { shipping_addresses { selected_shipping_method { method_code } } }
        }
      }`,
      { cartId: cart.cartId, carrier: carrierCode, method: methodCode },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[checkout] saveShippingMethod failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: magentoMessage(error, "Couldn't save the delivery method.") };
  }
}

/* ------------------------------------------------------------------ */
/* Step 3: payment + place order                                       */
/* ------------------------------------------------------------------ */

type PlaceOrderResponse = {
  placeOrder: {
    orderV2: { number: string } | null;
    errors: { message: string; code: string }[];
  };
};

export async function placeOrder(_prev: CheckoutFormState, formData: FormData): Promise<CheckoutFormState> {
  const paymentCode = field(formData, "payment_method");
  if (!paymentCode) return { error: "Please choose a payment method." };

  let orderNumber: string;
  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { error: "Your bag is empty." };

    await magentoQuery(
      `mutation SetPaymentMethod($cartId: String!, $code: String!) {
        setPaymentMethodOnCart(input: { cart_id: $cartId, payment_method: { code: $code } }) {
          cart { selected_payment_method { code } }
        }
      }`,
      { cartId: cart.cartId, code: paymentCode },
      { token: cart.token },
    );

    // The moment of truth: Magento re-checks stock, prices, coupon, address,
    // then converts the quote into a sales order (Sales → Orders in admin)
    // and sends the confirmation email.
    const data = await magentoQuery<PlaceOrderResponse>(
      `mutation PlaceOrder($cartId: String!) {
        placeOrder(input: { cart_id: $cartId }) {
          orderV2 { number }
          errors { message code }
        }
      }`,
      { cartId: cart.cartId },
      { token: cart.token },
    );

    const { orderV2, errors } = data.placeOrder;
    if (!orderV2) {
      return { error: errors[0]?.message ?? "Couldn't place your order. Please try again." };
    }
    orderNumber = orderV2.number;

    // The guest cart is now an order. Forget it; the next add-to-cart starts a new one.
    // (Customers get a fresh customerCart from Magento automatically.)
    if (!cart.token) await clearGuestCartId();
  } catch (error) {
    console.error("[checkout] placeOrder failed:", error);
    return { error: magentoMessage(error, "Couldn't place your order. Please try again.") };
  }

  // The header (bag badge + mini-cart) lives in the root layout. Next.js keeps
  // layouts in the browser between pages, so without this the old bag would
  // stay visible after the order. This tells Next.js "every page's data is
  // stale; re-read it from Magento", the way a Magento cache flush clears the
  // old minicart section.
  revalidatePath("/", "layout");

  // redirect() works by throwing, so it must be outside the try/catch above.
  redirect(`/checkout/success?order=${encodeURIComponent(orderNumber)}`);
}
