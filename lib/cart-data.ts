import "server-only";

import { unstable_rethrow } from "next/navigation";
import { getGiftCardSettings, readGiftCardLine } from "./gift-data";
import { magentoQuery, MagentoAuthError } from "./magento";
import { getCustomerToken, getGuestCartId } from "./session";
import type { Cart, CheckoutCart } from "./types";

/**
 * Reading the cart (for the cart page and the header badge).
 *
 * Which cart? Same rule as Magento's checkout session:
 *   - logged in  → the customer's cart (customerCart, found via the token)
 *   - guest      → the cart whose masked ID is in the guest cookie
 *
 * These read cookies, so any component calling them must sit inside <Suspense>.
 * Changing the cart happens in cart-actions.ts (Server Actions).
 */

const CART_FIELDS = `
  id
  total_quantity
  items {
    uid
    quantity
    product {
      name
      sku
      url_key
      small_image { url label }
    }
    prices {
      price { value currency }
      row_total { value currency }
    }
    ... on ConfigurableCartItem {
      configurable_options { option_label value_label }
    }
    ... on VirtualCartItem {
      customizable_options { customizable_option_uid label values { value } }
    }
  }
  prices {
    subtotal_excluding_tax { value currency }
    grand_total { value currency }
    discounts { label amount { value currency } }
  }
  applied_coupons { code }
  codilar_gift_options {
    gift_wrap_available
    gift_wrap_label
    gift_wrap_fee { value currency }
    gift_wrap
    gift_wrap_amount { value currency }
    gift_message_available
    ship_as_gift
    gift_receipt
    gift_card_available
    gift_card {
      code
      applied_amount { value currency }
      balance { value currency }
      remaining_after_order { value currency }
      problem
    }
  }
`;

/** Full cart, or null when the shopper has no cart yet (or it expired). */
export async function getCart(): Promise<Cart | null> {
  return loadCart<Cart>(CART_FIELDS);
}

/** Extra fields the checkout page needs on top of the normal cart. */
const CHECKOUT_FIELDS = `
  email
  is_virtual
  shipping_addresses {
    firstname
    lastname
    street
    city
    region { code label region_id }
    postcode
    country { code label }
    telephone
    available_shipping_methods {
      carrier_code
      method_code
      carrier_title
      method_title
      amount { value currency }
      available
      error_message
    }
    selected_shipping_method {
      carrier_code
      method_code
      carrier_title
      method_title
      amount { value currency }
    }
  }
  billing_address {
    firstname
    lastname
    street
    city
    region { code label region_id }
    postcode
    country { code label }
    telephone
  }
  gift_message { to from message }
  available_payment_methods { code title }
  selected_payment_method { code }
  prices { applied_taxes { label amount { value currency } } }
`;

/** Cart + addresses, delivery options and payment options, for /checkout. */
export async function getCheckoutCart(): Promise<CheckoutCart | null> {
  return loadCart<CheckoutCart>(CART_FIELDS + CHECKOUT_FIELDS);
}

/**
 * Loads the shopper's cart with the given fields.
 * (GraphQL merges the two `prices { … }` blocks into one.)
 */
async function loadCart<T extends Cart>(fields: string): Promise<T | null> {
  const token = await getCustomerToken();

  if (token) {
    try {
      const data = await magentoQuery<{ customerCart: T }>(
        `query CustomerCart { customerCart { ${fields} } }`,
        {},
        { token },
      );
      return clean(data.customerCart, await getGiftCardSettings());
    } catch (error) {
      // Token expired → fall through and show the guest cart (if any).
      if (!(error instanceof MagentoAuthError)) throw error;
    }
  }

  const cartId = await getGuestCartId();
  if (!cartId) return null;

  try {
    const data = await magentoQuery<{ cart: T }>(
      `query GuestCart($cartId: String!) { cart(cart_id: $cartId) { ${fields} } }`,
      { cartId },
    );
    return clean(data.cart, await getGiftCardSettings());
  } catch (error) {
    // Magento said no → the saved guest cart is gone (ordered, expired, or merged
    // into a customer cart). Treat as "no cart". Anything else (network down) is a real error.
    if (error instanceof Error && error.message.startsWith("Magento GraphQL error")) {
      return null;
    }
    throw error;
  }
}

/** Just the item count — used by the header badge on every page. */
export async function getCartQuantity(): Promise<number> {
  try {
    const cart = await getCart();
    return cart?.total_quantity ?? 0;
  } catch (error) {
    unstable_rethrow(error);
    return 0;
  }
}

/**
 * Magento may return null entries for items whose product was deleted.
 * Gift card lines also get their recipient/amount details attached (item.gift_card).
 */
function clean<T extends Cart>(cart: T, giftCardSettings: Awaited<ReturnType<typeof getGiftCardSettings>>): T {
  const items = (cart.items ?? [])
    .filter(Boolean)
    .map((item) => ({ ...item, gift_card: readGiftCardLine(item, giftCardSettings) }));
  return { ...cart, items };
}
