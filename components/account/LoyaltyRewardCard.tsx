import Link from "next/link";
import { getLoyaltyReward } from "@/lib/customer";
import { routes } from "@/lib/format";
import CopyCodeButton from "./CopyCodeButton";

/**
 * Account dashboard card for the "place 3 orders → 30% off" reward.
 * Reads cookies, so the page wraps it in its own <Suspense>: if Magento is
 * slow to answer, the rest of the dashboard still shows straight away.
 * Renders nothing when the programme is off.
 */
export default async function LoyaltyRewardCard() {
  const reward = await getLoyaltyReward();
  if (!reward) return null;

  const percent = Math.round(reward.discount_percent);
  const done = Math.min(reward.orders_placed, reward.orders_required);

  if (reward.status === "AVAILABLE" && reward.coupon_code) {
    return (
      <section className="mt-6 rounded-2xl border border-accent/30 bg-accent-soft p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">Loyalty reward unlocked</p>
        <h2 className="mt-1 text-lg font-bold">
          {percent}% off your next order
        </h2>
        <p className="mt-1 text-sm text-stone-700">
          Thanks for your {reward.orders_required} orders. This code is just for you and works once.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="rounded-xl border border-dashed border-stone-400 bg-white px-4 py-2 font-mono text-base font-semibold tracking-wider">
            {reward.coupon_code}
          </span>
          <CopyCodeButton code={reward.coupon_code} />
          <Link href={routes.cart} className="text-sm font-semibold underline underline-offset-2">
            Use it in your bag →
          </Link>
        </div>
      </section>
    );
  }

  if (reward.status === "USED") {
    return (
      <section className="mt-6 rounded-2xl border border-stone-200 p-6">
        <h2 className="font-semibold">Loyalty reward</h2>
        <p className="mt-2 text-sm text-stone-600">
          You&apos;ve used your {percent}% loyalty reward
          {reward.coupon_code ? (
            <>
              {" "}(<span className="font-mono">{reward.coupon_code}</span>)
            </>
          ) : null}
          . Thanks for shopping with us!
        </p>
      </section>
    );
  }

  // LOCKED: show progress.
  const left = reward.orders_required - done;
  return (
    <section className="mt-6 rounded-2xl border border-stone-200 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">Loyalty reward</h2>
        <p className="text-sm text-stone-500">
          {done} of {reward.orders_required} orders placed
        </p>
      </div>
      <p className="mt-2 text-sm text-stone-700">
        Place {left} more {left === 1 ? "order" : "orders"} to unlock{" "}
        <strong className="font-semibold">{percent}% off</strong> your next order.
      </p>
      <div
        className="mt-4 flex gap-1.5"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={reward.orders_required}
        aria-valuenow={done}
        aria-label="Orders placed"
      >
        {Array.from({ length: reward.orders_required }, (_, i) => (
          <div key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-stone-900" : "bg-stone-200"}`} />
        ))}
      </div>
    </section>
  );
}

export function LoyaltyRewardSkeleton() {
  return <div className="mt-6 h-32 animate-pulse rounded-2xl bg-stone-100" />;
}
