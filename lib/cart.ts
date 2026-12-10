/**
 * Cookie names and lifetimes.
 *
 * Kept in their own file because a "use server" file may only export async
 * functions — several files import these constants.
 */

/** Remembers a guest shopper's Magento cart ID (masked quote ID). */
export const CART_COOKIE = "stride_cart_id";

/** Guest carts live in Magento for a while; keep the cookie for 30 days. */
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

/** Holds the Magento customer token after sign-in. httpOnly, so browser JS can't read it. */
export const CUSTOMER_COOKIE = "stride_customer_token";

/**
 * Should match Magento's customer token lifetime:
 * Stores → Configuration → Services → OAuth → Access Token Expiration →
 * Customer Token Lifetime (hours). Magento's default is 1 hour.
 */
export const CUSTOMER_COOKIE_MAX_AGE = 60 * 60;
