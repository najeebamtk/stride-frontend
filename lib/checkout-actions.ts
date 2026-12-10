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
 *   Step 1  Shipping address  setGuestEmailOnCart (guests only)
 *                             setShippingAddressesOnCart
 *                             setBillingAddressOnCart (same as shipping)
 *   Step 2  Delivery method   setShippingMethodsOnCart
 *   Step 3  Payment           setPaymentMethodOnCart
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
/* Step 1: contact + shipping address                                  */
/* ------------------------------------------------------------------ */

export async function saveShippingAddress(
  _prev: CheckoutFormState,
  formData: FormData,
): Promise<CheckoutFormState> {
  const values = {
    email: field(formData, "email"),
    firstname: field(formData, "firstname"),
    lastname: field(formData, "lastname"),
    street1: field(formData, "street1"),
    street2: field(formData, "street2"),
    city: field(formData, "city"),
    country_code: field(formData, "country_code"),
    region_id: field(formData, "region_id"),
    region: field(formData, "region"),
    postcode: field(formData, "postcode"),
    telephone: field(formData, "telephone"),
  };
  const saveInAddressBook = formData.get("save_in_address_book") === "on";

  const required: [keyof typeof values, string][] = [
    ["firstname", "first name"],
    ["lastname", "last name"],
    ["street1", "street address"],
    ["city", "city"],
    ["country_code", "country"],
    ["postcode", "postal code"],
    ["telephone", "phone number"],
  ];
  const missing = required.filter(([key]) => !values[key]).map(([, label]) => label);
  if (missing.length) return { error: `Please enter your ${missing.join(", ")}.`, values };

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { error: "Your bag is empty.", values };

    // Guests: Magento needs an email to send the order confirmation to.
    if (!cart.token) {
      if (!EMAIL_PATTERN.test(values.email)) return { error: "Please enter a valid email address.", values };
      await magentoQuery(
        `mutation SetGuestEmail($cartId: String!, $email: String!) {
          setGuestEmailOnCart(input: { cart_id: $cartId, email: $email }) { cart { email } }
        }`,
        { cartId: cart.cartId, email: values.email },
      );
    }

    const address = {
      firstname: values.firstname,
      lastname: values.lastname,
      street: [values.street1, values.street2].filter(Boolean),
      city: values.city,
      country_code: values.country_code,
      postcode: values.postcode,
      telephone: values.telephone,
      // Countries with a state list (US, IN…) send region_id; others send free text.
      ...(values.region_id ? { region_id: Number(values.region_id) } : { region: values.region }),
      // Only customers have an address book.
      save_in_address_book: !!cart.token && saveInAddressBook,
    };

    await magentoQuery(
      `mutation SetShippingAddress($cartId: String!, $address: CartAddressInput!) {
        setShippingAddressesOnCart(input: {
          cart_id: $cartId
          shipping_addresses: [{ address: $address }]
        }) {
          cart { shipping_addresses { city } }
        }
      }`,
      { cartId: cart.cartId, address },
      { token: cart.token },
    );

    // Billing = shipping. (A "different billing address" option could be added later.)
    await magentoQuery(
      `mutation SetBillingAddress($cartId: String!) {
        setBillingAddressOnCart(input: {
          cart_id: $cartId
          billing_address: { same_as_shipping: true }
        }) {
          cart { billing_address { city } }
        }
      }`,
      { cartId: cart.cartId },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[checkout] saveShippingAddress failed:", error instanceof Error ? error.message : error);
    return { error: magentoMessage(error, "Couldn't save your address. Please try again."), values };
  }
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
