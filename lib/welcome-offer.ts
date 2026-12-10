import "server-only";

import { magentoQuery, MagentoAuthError } from "./magento";
import { getCustomerToken } from "./session";

/**
 * Who should see the SAVE10 welcome offer?
 *
 *   "guest"       → not signed in: "New here? … Join now"
 *   "first-order" → signed in, no orders yet: the code still works for them
 *   "none"        → signed in and has already ordered: SAVE10 can't be used again, hide it
 *
 * Reads cookies, so call it from a component inside <Suspense>.
 */
export type WelcomeOfferAudience = "guest" | "first-order" | "none";

export async function getWelcomeOfferAudience(): Promise<WelcomeOfferAudience> {
  const token = await getCustomerToken();
  if (!token) return "guest";

  try {
    const data = await magentoQuery<{ customer: { orders: { total_count: number } | null } }>(
      `query CustomerHasOrders { customer { orders(pageSize: 1) { total_count } } }`,
      {},
      { token },
    );
    return (data.customer.orders?.total_count ?? 0) > 0 ? "none" : "first-order";
  } catch (error) {
    // Expired token → treat as a guest. Any other Magento error → don't show the offer.
    return error instanceof MagentoAuthError ? "guest" : "none";
  }
}
