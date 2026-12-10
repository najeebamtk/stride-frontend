/**
 * A tiny browser-side signal: "open the mini-cart".
 *
 * Add-to-cart buttons live far away from the header in the component tree,
 * so instead of passing props through every layer they fire this event on
 * `window`, and the MiniCart listens for it.
 */
export const OPEN_MINI_CART_EVENT = "stride:open-mini-cart";

export function openMiniCart() {
  window.dispatchEvent(new Event(OPEN_MINI_CART_EVENT));
}
