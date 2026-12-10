import "server-only";

import { cache } from "react";
import { magentoQuery, MagentoAuthError } from "./magento";
import { GIFT_CARD_FIELDS } from "./gift-data";
import { getCustomerToken } from "./session";
import type { Customer, CustomerOrderDetail, CustomerOrderFull, LoyaltyReward } from "./types";

/**
 * The logged-in customer, or null for guests / expired tokens.
 * Reads cookies, so call it from a component inside <Suspense>.
 */
export async function getCustomer(): Promise<Customer | null> {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{ customer: Customer }>(
      `query Customer {
        customer {
          firstname
          lastname
          email
          is_subscribed
          orders(pageSize: 20) {
            items {
              number
              order_date
              status
              total { grand_total { value currency } }
            }
          }
        }
      }`,
      {},
      { token },
    );
    // Newest first. (Sorting in the query needs Magento 2.4.5+, so do it here.)
    const orders = [...(data.customer.orders?.items ?? [])]
      .sort((a, b) => b.order_date.localeCompare(a.order_date))
      .slice(0, 5);
    return { ...data.customer, orders: { items: orders } };
  } catch (error) {
    if (error instanceof MagentoAuthError) return null;
    throw error;
  }
}

/** Cheap check for the header: is there a customer cookie at all? (No Magento call.) */
export async function isSignedIn(): Promise<boolean> {
  return !!(await getCustomerToken());
}

/**
 * Just the first name, for the "Hi, Najeeba" greeting in the header.
 * A tiny query (no orders), so it's cheap to run on every page.
 * Returns null for guests or an expired token.
 */
export async function getCustomerFirstName(): Promise<string | null> {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{ customer: { firstname: string } }>(
      `query CustomerFirstName { customer { firstname } }`,
      {},
      { token },
    );
    return data.customer.firstname || null;
  } catch (error) {
    if (error instanceof MagentoAuthError) return null;
    throw error;
  }
}

/**
 * All of the customer's orders (newest first) with their items, for /account/orders.
 * Returns null for guests or an expired token, so the page can send them to sign in.
 * Like Magento's sales/order/history page.
 */
export async function getCustomerOrders(): Promise<CustomerOrderDetail[] | null> {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{ customer: { orders: { items: CustomerOrderDetail[] } | null } }>(
      `query CustomerOrders {
        customer {
          orders(pageSize: 100) {
            items {
              number
              order_date
              status
              total {
                grand_total { value currency }
                subtotal: subtotal_excl_tax { value currency }
                total_shipping { value currency }
              }
              items {
                id
                product_name
                product_sku
                quantity_ordered
                product_sale_price { value currency }
                selected_options { label value }
              }
            }
          }
        }
      }`,
      {},
      { token },
    );
    // Newest first. (Sorting in the query needs Magento 2.4.5+, so do it here.)
    return [...(data.customer.orders?.items ?? [])].sort((a, b) => b.order_date.localeCompare(a.order_date));
  } catch (error) {
    if (error instanceof MagentoAuthError) return null;
    throw error;
  }
}

/** Same address fields for shipping and billing. */
const ORDER_ADDRESS_FIELDS = `firstname lastname company street city region postcode country_code telephone`;

/**
 * One order with everything the detail page needs, looked up by its number ("000000012").
 * Like Magento's sales/order/view page.
 *
 * Returns:
 *   - `{ signedIn: false }` for guests or an expired token → send them to sign in
 *   - `{ signedIn: true, order: null }` when the number isn't one of THIS customer's orders → 404
 *
 * Safe by design: `customer { orders }` only ever returns the signed-in customer's own orders,
 * so typing someone else's order number in the URL just finds nothing.
 */
export async function getCustomerOrder(
  number: string,
): Promise<{ signedIn: false } | { signedIn: true; order: CustomerOrderFull | null }> {
  const token = await getCustomerToken();
  if (!token) return { signedIn: false };

  try {
    const data = await magentoQuery<{ customer: { orders: { items: CustomerOrderFull[] } | null } }>(
      `query CustomerOrder($number: String!) {
        customer {
          orders(filter: { number: { eq: $number } }) {
            items {
              number
              order_date
              status
              shipping_method
              shipping_address { ${ORDER_ADDRESS_FIELDS} }
              billing_address { ${ORDER_ADDRESS_FIELDS} }
              payment_methods { name type }
              applied_coupons { code }
              codilar_gift_options {
                gift_wrap
                gift_wrap_amount { value currency }
                ship_as_gift
                gift_receipt
                gift_message { to from message }
                gift_card_code
                gift_card_amount { value currency }
                issued_gift_cards { ${GIFT_CARD_FIELDS} }
              }
              items {
                id
                product_name
                product_sku
                product_url_key
                quantity_ordered
                quantity_shipped
                quantity_canceled
                quantity_refunded
                product_sale_price { value currency }
                selected_options { label value }
                product { small_image { url label } }
              }
              total {
                grand_total { value currency }
                subtotal: subtotal_excl_tax { value currency }
                total_shipping { value currency }
                total_tax { value currency }
                discounts { label amount { value currency } }
              }
            }
          }
        }
      }`,
      { number },
      { token },
    );
    return { signedIn: true, order: data.customer.orders?.items[0] ?? null };
  } catch (error) {
    if (error instanceof MagentoAuthError) return { signedIn: false };
    throw error;
  }
}

/**
 * The "place 3 orders → 30% off" reward (Magento module Codilar_LoyaltyReward).
 * Null for guests, when the programme is switched off in Magento, or if the
 * module isn't installed. A reward problem should never break the page it's on.
 *
 * Wrapped in React cache(): the announcement bar, popup and page can all ask
 * for it, but Magento is only called once per request.
 */
export const getLoyaltyReward = cache(async (): Promise<LoyaltyReward | null> => {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{ customer: { loyalty_reward: LoyaltyReward | null } }>(
      `query LoyaltyReward {
        customer {
          loyalty_reward { status orders_placed orders_required discount_percent coupon_code }
        }
      }`,
      {},
      { token },
    );
    return data.customer.loyalty_reward;
  } catch (error) {
    if (!(error instanceof MagentoAuthError)) {
      console.warn("[loyalty] could not load reward:", error instanceof Error ? error.message : error);
    }
    return null;
  }
});
