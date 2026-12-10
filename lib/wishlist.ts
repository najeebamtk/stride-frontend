import "server-only";

import { PRODUCT_SUMMARY_FIELDS } from "./catalog";
import { magentoQuery, MagentoAuthError } from "./magento";
import { getCustomerToken } from "./session";
import type { Wishlist, WishlistItem } from "./types";

/**
 * The signed-in customer's wishlist (Magento_Wishlist / WishlistGraphQl).
 *
 * Magento wishlists belong to customer accounts, so guests have none: this
 * returns null for them (same as Luma, which asks guests to sign in first).
 * Reads cookies, so call it from a component inside <Suspense>.
 */
export async function getWishlist(): Promise<Wishlist | null> {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{
      customer: {
        wishlists: { id: string; items_v2: { items: (WishlistItem | null)[] } | null }[];
      };
    }>(
      `query CustomerWishlist {
        customer {
          wishlists {
            id
            items_v2(pageSize: 100) {
              items {
                id
                added_at
                product { ${PRODUCT_SUMMARY_FIELDS} stock_status }
              }
            }
          }
        }
      }`,
      {},
      { token },
    );

    const first = data.customer.wishlists[0];
    if (first) {
      const items = (first.items_v2?.items ?? [])
        // Disabled / deleted products come back as null.
        .filter((i): i is WishlistItem => !!i?.product)
        .sort((a, b) => b.added_at.localeCompare(a.added_at));
      return { id: first.id, items };
    }

    // A brand-new customer has no wishlist row yet. The older `wishlist` field
    // creates one on the fly (like Luma does on the first "Add to Wish List").
    const created = await magentoQuery<{ customer: { wishlist: { id: string } } }>(
      `query CreateWishlist { customer { wishlist { id } } }`,
      {},
      { token },
    );
    return { id: created.customer.wishlist.id, items: [] };
  } catch (error) {
    if (error instanceof MagentoAuthError) return null;
    throw error;
  }
}
