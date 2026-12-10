/**
 * Coupon settings shared by the storefront.
 *
 * The discount itself lives in Magento (Marketing → Cart Price Rules), and the
 * first-order rule is enforced there by Codilar_FirstOrderCoupon. This file
 * only controls what the storefront shows and checks.
 */

/** The new-customer offer shown in the announcement bar, popup, cart and sign-up page. */
export const WELCOME_OFFER = {
  code: "SAVE10",
  percent: 10,
};

/** Codes limited to a customer's first order (UPPERCASE). Keep in sync with the module's di.xml. */
export const FIRST_ORDER_COUPONS = [WELCOME_OFFER.code];

export function isFirstOrderCoupon(code: string) {
  return FIRST_ORDER_COUPONS.includes(code.trim().toUpperCase());
}
