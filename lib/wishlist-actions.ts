"use server";

import { refresh } from "next/cache";
import { addToCart } from "./cart-actions";
import { magentoQuery } from "./magento";
import { getCustomerToken } from "./session";
import { getWishlist } from "./wishlist";

/**
 * Wishlist Server Actions: the heart button, "Remove" and "Move to bag".
 * Each one calls refresh() so the header heart count and the wishlist page update.
 */

export type WishlistActionResult =
  | { ok: true; inWishlist: boolean }
  | { ok: false; needsLogin?: boolean; message: string };

type UserErrors = { user_errors: { message: string }[] };

async function remove(token: string, wishlistId: string, itemId: string) {
  const data = await magentoQuery<{ removeProductsFromWishlist: UserErrors }>(
    `mutation RemoveFromWishlist($wishlistId: ID!, $ids: [ID!]!) {
      removeProductsFromWishlist(wishlistId: $wishlistId, wishlistItemsIds: $ids) {
        user_errors { message }
      }
    }`,
    { wishlistId, ids: [itemId] },
    { token },
  );
  const err = data.removeProductsFromWishlist.user_errors[0];
  if (err) throw new Error(err.message);
}

/** Heart button: add the product, or remove it if it's already saved. */
export async function toggleWishlist(sku: string): Promise<WishlistActionResult> {
  const token = await getCustomerToken();
  if (!token) return { ok: false, needsLogin: true, message: "Sign in to save items." };

  try {
    const wishlist = await getWishlist();
    if (!wishlist) return { ok: false, needsLogin: true, message: "Your session expired. Please sign in again." };

    const existing = wishlist.items.find((i) => i.product.sku === sku);
    if (existing) {
      await remove(token, wishlist.id, existing.id);
      refresh();
      return { ok: true, inWishlist: false };
    }

    const data = await magentoQuery<{ addProductsToWishlist: UserErrors }>(
      `mutation AddToWishlist($wishlistId: ID!, $items: [WishlistItemInput!]!) {
        addProductsToWishlist(wishlistId: $wishlistId, wishlistItems: $items) {
          user_errors { message }
        }
      }`,
      { wishlistId: wishlist.id, items: [{ sku, quantity: 1 }] },
      { token },
    );
    const err = data.addProductsToWishlist.user_errors[0];
    if (err) return { ok: false, message: err.message };

    refresh();
    return { ok: true, inWishlist: true };
  } catch (error) {
    console.warn("[wishlist] toggle failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: "Couldn't update your wishlist. Please try again." };
  }
}

/** "Remove" on the wishlist page. */
export async function removeWishlistItem(itemId: string): Promise<{ ok: boolean; message?: string }> {
  const token = await getCustomerToken();
  if (!token) return { ok: false, message: "Please sign in again." };
  try {
    const wishlist = await getWishlist();
    if (!wishlist) return { ok: false, message: "Please sign in again." };
    await remove(token, wishlist.id, itemId);
    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[wishlist] remove failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: "Couldn't remove this item." };
  }
}

/** "Move to bag": add to cart, then take it off the wishlist (Luma's "Add to Cart" in My Wish List). */
export async function moveWishlistItemToCart(
  itemId: string,
  sku: string,
): Promise<{ ok: boolean; message?: string }> {
  const added = await addToCart(sku, 1);
  if (!added.ok) return { ok: false, message: added.message };
  const removed = await removeWishlistItem(itemId);
  // Added to the bag but still on the wishlist: not worth an error message.
  if (!removed.ok) refresh();
  return { ok: true };
}
