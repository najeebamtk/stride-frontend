import { getLoyaltyReward } from "@/lib/customer";
import LoyaltyRewardPopup from "./LoyaltyRewardPopup";

/**
 * Decides on the server which loyalty popup a signed-in customer gets:
 *   - unused code     → "You've unlocked 30% off" (with the code)
 *   - not earned yet  → "Place 3 orders, get 30% off" (with their progress)
 *   - guests / code already used → nothing
 * Reads cookies, so the layout wraps it in <Suspense>.
 */
export default async function LoyaltyRewardNotice() {
  const reward = await getLoyaltyReward();
  if (!reward) return null;

  const percent = Math.round(reward.discount_percent);

  if (reward.status === "AVAILABLE" && reward.coupon_code) {
    return (
      <LoyaltyRewardPopup kind="unlocked" code={reward.coupon_code} percent={percent} ordersRequired={reward.orders_required} />
    );
  }

  if (reward.status === "LOCKED") {
    return (
      <LoyaltyRewardPopup
        kind="progress"
        percent={percent}
        ordersRequired={reward.orders_required}
        ordersPlaced={reward.orders_placed}
      />
    );
  }

  return null;
}
