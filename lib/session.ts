import "server-only";

import { cookies } from "next/headers";
import {
  CART_COOKIE,
  CART_COOKIE_MAX_AGE,
  CUSTOMER_COOKIE,
  CUSTOMER_COOKIE_MAX_AGE,
} from "./cart";

/**
 * The one place that reads and writes the shopper's cookies.
 *
 * Think of it as Magento's Customer\Model\Session + Checkout\Model\Session:
 *   - customer token  → "who is logged in"
 *   - guest cart ID   → "which quote belongs to this anonymous visitor"
 *
 * Reading works anywhere on the server. Writing (set/delete) only works in
 * Server Actions and Route Handlers — not while a page is rendering.
 */

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function getCustomerToken(): Promise<string | undefined> {
  return (await cookies()).get(CUSTOMER_COOKIE)?.value;
}

export async function setCustomerToken(token: string) {
  (await cookies()).set(CUSTOMER_COOKIE, token, { ...baseCookie, maxAge: CUSTOMER_COOKIE_MAX_AGE });
}

export async function clearCustomerToken() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export async function getGuestCartId(): Promise<string | undefined> {
  return (await cookies()).get(CART_COOKIE)?.value;
}

export async function setGuestCartId(cartId: string) {
  (await cookies()).set(CART_COOKIE, cartId, { ...baseCookie, maxAge: CART_COOKIE_MAX_AGE });
}

export async function clearGuestCartId() {
  (await cookies()).delete(CART_COOKIE);
}
