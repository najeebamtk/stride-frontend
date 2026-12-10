"use server";

import { refresh } from "next/cache";
import { isFirstOrderCoupon } from "./coupons";
import { createGuestCart, resolveCart, STALE_CART, type CartRef } from "./cart-ref";
import { magentoQuery } from "./magento";

/**
 * Server Actions for the cart.
 *
 * A Server Action is a function the browser can call like an API endpoint,
 * but you write it as a normal function — similar to a Magento frontend
 * controller that the "Add to Cart" form posts to. It runs only on the server,
 * so the Magento URL and the customer token stay private.
 *
 * Which cart do we use?
 *   - Logged in → customerCart (Magento creates one if the customer has none)
 *   - Guest     → masked cart ID from the cookie, or createEmptyCart for a new one
 *
 * After every change we call refresh(), which tells Next.js to re-render the
 * current page on the server — so the header badge and the cart page show
 * the new numbers without a full reload.
 */

export type CartActionResult =
  | { ok: true; totalQuantity: number }
  | { ok: false; message: string };

/** Kept for existing imports (QuickAddButton). */
export type AddToCartResult = CartActionResult;

/* ------------------------------------------------------------------ */
/* Add                                                                 */
/* ------------------------------------------------------------------ */

type AddProductsResponse = {
  addProductsToCart: {
    cart: { total_quantity: number };
    user_errors: { code: string; message: string }[];
  };
};

function addItem({ cartId, token }: CartRef, sku: string, quantity: number, selectedOptions: string[]) {
  // For a configurable product, `sku` is the PARENT sku and selected_options holds
  // the option-value uids (colour + size). Magento works out the child product itself.
  const item = selectedOptions.length
    ? { sku, quantity, selected_options: selectedOptions }
    : { sku, quantity };
  return magentoQuery<AddProductsResponse>(
    `mutation AddToCart($cartId: String!, $items: [CartItemInput!]!) {
      addProductsToCart(cartId: $cartId, cartItems: $items) {
        cart { total_quantity }
        user_errors { code message }
      }
    }`,
    { cartId, items: [item] },
    { token },
  );
}

export async function addToCart(
  sku: string,
  quantity = 1,
  /** Configurable products only: the uids of the chosen colour, size… */
  selectedOptions: string[] = [],
): Promise<CartActionResult> {
  if (!sku || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return { ok: false, message: "Invalid product or quantity." };
  }
  if (!Array.isArray(selectedOptions) || selectedOptions.some((o) => typeof o !== "string" || !o)) {
    return { ok: false, message: "Invalid product options." };
  }

  try {
    let cart = (await resolveCart({ create: true }))!;

    let result: AddProductsResponse;
    try {
      result = await addItem(cart, sku, quantity, selectedOptions);
    } catch (error) {
      const isStaleGuestCart =
        !cart.token && error instanceof Error && STALE_CART.test(error.message);
      if (!isStaleGuestCart) throw error;
      // The old guest cart is gone — start a fresh one and try once more.
      cart = { cartId: await createGuestCart() };
      result = await addItem(cart, sku, quantity, selectedOptions);
    }

    const userError = result.addProductsToCart.user_errors[0];
    if (userError) {
      return { ok: false, message: userError.message };
    }

    refresh();
    return { ok: true, totalQuantity: result.addProductsToCart.cart.total_quantity };
  } catch (error) {
    console.error("[cart] addToCart failed:", error);
    return { ok: false, message: "Couldn't add to cart. Please try again." };
  }
}

/* ------------------------------------------------------------------ */
/* Update quantity / remove                                            */
/* ------------------------------------------------------------------ */

export async function updateCartItem(itemUid: string, quantity: number): Promise<CartActionResult> {
  if (!itemUid || !Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    return { ok: false, message: "Invalid quantity." };
  }
  if (quantity === 0) return removeCartItem(itemUid);

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your cart has expired." };

    const data = await magentoQuery<{ updateCartItems: { cart: { total_quantity: number } } }>(
      `mutation UpdateCartItem($cartId: String!, $uid: ID!, $quantity: Float!) {
        updateCartItems(input: {
          cart_id: $cartId
          cart_items: [{ cart_item_uid: $uid, quantity: $quantity }]
        }) {
          cart { total_quantity }
        }
      }`,
      { cartId: cart.cartId, uid: itemUid, quantity },
      { token: cart.token },
    );

    refresh();
    return { ok: true, totalQuantity: data.updateCartItems.cart.total_quantity };
  } catch (error) {
    console.error("[cart] updateCartItem failed:", error);
    // Magento's message is useful here, e.g. "The requested qty is not available".
    const message = error instanceof Error ? error.message.replace(/^Magento GraphQL error: /, "") : "";
    return { ok: false, message: message || "Couldn't update quantity." };
  }
}

export async function removeCartItem(itemUid: string): Promise<CartActionResult> {
  if (!itemUid) return { ok: false, message: "Invalid item." };

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your cart has expired." };

    const data = await magentoQuery<{ removeItemFromCart: { cart: { total_quantity: number } } }>(
      `mutation RemoveCartItem($cartId: String!, $uid: ID!) {
        removeItemFromCart(input: { cart_id: $cartId, cart_item_uid: $uid }) {
          cart { total_quantity }
        }
      }`,
      { cartId: cart.cartId, uid: itemUid },
      { token: cart.token },
    );

    refresh();
    return { ok: true, totalQuantity: data.removeItemFromCart.cart.total_quantity };
  } catch (error) {
    console.error("[cart] removeCartItem failed:", error);
    return { ok: false, message: "Couldn't remove item. Please try again." };
  }
}

/* ------------------------------------------------------------------ */
/* Coupons                                                             */
/* ------------------------------------------------------------------ */

export type CouponResult = { ok: true } | { ok: false; message: string };

/** How many orders this customer has placed. */
async function customerOrderCount(token: string): Promise<number> {
  const data = await magentoQuery<{ customer: { orders: { total_count: number } | null } }>(
    `query CustomerOrderCount { customer { orders(pageSize: 1) { total_count } } }`,
    {},
    { token },
  );
  return data.customer.orders?.total_count ?? 0;
}

/**
 * Apply a coupon code (Magento: applyCouponToCart).
 *
 * For first-order codes like SAVE10 we check here first: the shopper must be
 * signed in and have no previous orders. The discount amount and other rules
 * come from the Cart Price Rule in Magento admin.
 */
export async function applyCoupon(rawCode: string): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code || code.length > 64) return { ok: false, message: "Please enter a coupon code." };

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    if (isFirstOrderCoupon(code)) {
      if (!cart.token) {
        return { ok: false, message: `Sign in or create an account to use ${code} on your first order.` };
      }
      if ((await customerOrderCount(cart.token)) > 0) {
        return { ok: false, message: `${code} is only valid on your first order.` };
      }
    }

    await magentoQuery(
      `mutation ApplyCoupon($cartId: String!, $code: String!) {
        applyCouponToCart(input: { cart_id: $cartId, coupon_code: $code }) {
          cart { applied_coupons { code } }
        }
      }`,
      { cartId: cart.cartId, code },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[cart] applyCoupon failed:", error instanceof Error ? error.message : error);
    // Magento's own messages are shopper-friendly, e.g.
    // 'The coupon code "XYZ" is not valid.' or 'A coupon is already applied to the cart…'
    const message = error instanceof Error ? error.message.replace(/^Magento GraphQL error: /, "") : "";
    return { ok: false, message: message || "Couldn't apply that code. Please try again." };
  }
}

export async function removeCoupon(): Promise<CouponResult> {
  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    await magentoQuery(
      `mutation RemoveCoupon($cartId: String!) {
        removeCouponFromCart(input: { cart_id: $cartId }) {
          cart { applied_coupons { code } }
        }
      }`,
      { cartId: cart.cartId },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.error("[cart] removeCoupon failed:", error);
    return { ok: false, message: "Couldn't remove the code. Please try again." };
  }
}
