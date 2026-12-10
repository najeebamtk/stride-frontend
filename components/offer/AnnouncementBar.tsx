import Link from "next/link";
import { WELCOME_OFFER } from "@/lib/coupons";
import { getLoyaltyReward } from "@/lib/customer";
import { routes } from "@/lib/format";
import { getWelcomeOfferAudience } from "@/lib/welcome-offer";

/**
 * Thin promo strip above the header, on every page.
 *
 * Depends on who is visiting (reads cookies), so the layout wraps it in <Suspense>:
 *   - customers with an unused loyalty code: "You've unlocked 30% off… LOYAL30-…"
 *   - guests:                 "New here? Get 10% off… Join now"
 *   - customers, no order yet: "Your 10% off is waiting… use SAVE10 at checkout"
 *   - customers who ordered, under 3 orders: "1 more order to unlock 30% off"
 *   - otherwise:              nothing
 */
export default async function AnnouncementBar() {
  // Both run at once. getLoyaltyReward() returns null for guests without calling Magento.
  const [audience, reward] = await Promise.all([getWelcomeOfferAudience(), getLoyaltyReward()]);

  const codeChip = (code: string) => (
    <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold tracking-wider">{code}</span>
  );

  // The loyalty reward wins: it's personal and worth more.
  if (reward?.status === "AVAILABLE" && reward.coupon_code) {
    return (
      <div className="bg-stone-900 px-4 py-2 text-center text-xs text-white sm:text-sm">
        🎉 You&apos;ve unlocked <strong className="font-semibold">{Math.round(reward.discount_percent)}% off</strong> your next
        order. Use code {codeChip(reward.coupon_code)}
        <Link href={routes.cart} className="ml-2 font-semibold underline underline-offset-2 hover:text-accent-light">
          Go to bag
        </Link>
      </div>
    );
  }

  // Has ordered (so SAVE10 no longer applies) but hasn't reached the reward yet.
  if (audience === "none" && reward?.status === "LOCKED") {
    const left = Math.max(reward.orders_required - reward.orders_placed, 1);
    return (
      <div className="bg-stone-900 px-4 py-2 text-center text-xs text-white sm:text-sm">
        {left === 1 ? "Just 1 more order" : `${left} more orders`} to unlock{" "}
        <strong className="font-semibold">{Math.round(reward.discount_percent)}% off</strong> your next one.
        <Link href={routes.account} className="ml-2 font-semibold underline underline-offset-2 hover:text-accent-light">
          See progress
        </Link>
      </div>
    );
  }

  if (audience === "none") return null;

  return (
    <div className="bg-stone-900 px-4 py-2 text-center text-xs text-white sm:text-sm">
      {audience === "guest" ? (
        <>
          New here? Get <strong className="font-semibold">{WELCOME_OFFER.percent}% off</strong> your first order with code{" "}
          {codeChip(WELCOME_OFFER.code)}
          <Link href={routes.register} className="ml-2 font-semibold underline underline-offset-2 hover:text-accent-light">
            Join now
          </Link>
        </>
      ) : (
        <>
          Your <strong className="font-semibold">{WELCOME_OFFER.percent}% off</strong> is waiting. Use code{" "}
          {codeChip(WELCOME_OFFER.code)} at checkout on your first order.
        </>
      )}
    </div>
  );
}
