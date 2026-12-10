import type { Money } from "./types";

export function formatPrice({ value, currency }: Money): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
}

/** Storefront URLs. Pages for these routes are built in later steps. */
export const routes = {
  category: (urlPath: string) => `/category/${urlPath}`,
  product: (urlKey: string) => `/product/${urlKey}`,
  search: "/search",
  /** Every shoe in the catalogue. */
  allProducts: "/products",
  cart: "/cart",
  checkout: "/checkout",
  checkoutSuccess: "/checkout/success",
  account: "/account",
  orders: "/account/orders",
  order: (number: string) => `/account/orders/${encodeURIComponent(number)}`,
  wishlist: "/account/wishlist",
  login: "/account/login",
  register: "/account/register",
  giftCards: "/gift-cards",
  giftCardBalance: "/gift-cards#balance",
  myGiftCards: "/account#gift-cards",
};

/**
 * Magento returns a placeholder image URL when a product has no photo.
 * We treat that like "no image" and show our own fallback instead.
 */
export function isRealImage(url: string | undefined | null): url is string {
  return !!url && !url.includes("/placeholder/");
}

/**
 * Magento order dates come as "2026-12-08 10:15:00" in UTC.
 * → "8 Dec 2026" (or "8 Dec 2026, 3:45 pm" with time: true).
 */
export function formatOrderDate(magentoDate: string, { time = false }: { time?: boolean } = {}): string {
  const date = new Date(magentoDate.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return magentoDate.slice(0, 10);
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(time ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  });
}

/** "2027-12-10" (a date with no time, e.g. a gift card expiry) → "10 Dec 2027". */
export function formatDay(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
