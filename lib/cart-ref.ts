import "server-only";

import { magentoQuery, MagentoAuthError } from "./magento";
import {
  clearCustomerToken,
  getCustomerToken,
  getGuestCartId,
  setGuestCartId,
} from "./session";

/**
 * "Which Magento cart belongs to this shopper?" Shared by the cart and checkout
 * Server Actions. Kept out of the "use server" files on purpose: everything
 * exported from those becomes callable from the browser, and this is internal.
 */

export type CartRef = { cartId: string; token?: string };

/* ------------------------------------------------------------------ */
/* Finding / creating the right cart                                   */
/* ------------------------------------------------------------------ */

async function customerCartId(token: string): Promise<string> {
  const data = await magentoQuery<{ customerCart: { id: string } }>(
    `query CustomerCartId { customerCart { id } }`,
    {},
    { token },
  );
  return data.customerCart.id;
}

export async function createGuestCart(): Promise<string> {
  // createEmptyCart works on every Magento 2.4.x (createGuestCart needs 2.4.7+).
  const data = await magentoQuery<{ createEmptyCart: string }>(
    `mutation CreateCart { createEmptyCart }`,
  );
  const cartId = data.createEmptyCart;
  await setGuestCartId(cartId);
  return cartId;
}

/**
 * The cart this shopper should use. With `create: false` it returns null
 * instead of creating a new guest cart (no point creating one just to remove an item).
 */
export async function resolveCart({ create }: { create: boolean }): Promise<CartRef | null> {
  const token = await getCustomerToken();
  if (token) {
    try {
      return { cartId: await customerCartId(token), token };
    } catch (error) {
      if (!(error instanceof MagentoAuthError)) throw error;
      // Token expired: forget it and carry on as a guest.
      await clearCustomerToken();
    }
  }

  const guestId = await getGuestCartId();
  if (guestId) return { cartId: guestId };
  return create ? { cartId: await createGuestCart() } : null;
}

/** Magento's wording when a saved cart ID is no longer usable (expired, or already ordered). */
export const STALE_CART = /could not find a cart|isn't active|is not active|cannot perform operations on cart/i;

