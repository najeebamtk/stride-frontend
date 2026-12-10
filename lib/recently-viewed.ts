/**
 * "Recently viewed" history, kept in the shopper's browser (localStorage).
 *
 * Same idea as Luma's recently-viewed widget, which also stores product IDs in
 * localStorage ("recently_viewed_product"). We keep only SKUs, newest first,
 * and fetch fresh name / price / image from Magento when showing them, so
 * prices are never stale. Works for guests and customers alike.
 *
 * Browser-only: call these from Client Components (useEffect / event handlers).
 */

const KEY = "stride_recently_viewed";
const MAX = 12;

/** Fired on window when the list changes, so every strip on the page can update. */
export const RECENTLY_VIEWED_EVENT = "stride:recently-viewed";

export function getRecentlyViewed(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    // Private mode / storage blocked / bad JSON → just no history.
    return [];
  }
}

export function addRecentlyViewed(sku: string) {
  try {
    const next = [sku, ...getRecentlyViewed().filter((s) => s !== sku)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // Storage unavailable: nothing to remember.
  }
}

export function clearRecentlyViewed() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    // ignore
  }
}
