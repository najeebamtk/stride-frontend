import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getLoyaltyReward, isSignedIn } from "@/lib/customer";
import { routes } from "@/lib/format";
import CopyCodeButton from "@/components/account/CopyCodeButton";
import type { LoyaltyReward } from "@/lib/types";

export const metadata: Metadata = { title: "Order placed" };

/** /checkout/success?order=000000012 — shown after placeOrder succeeds. */
export default function CheckoutSuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center sm:py-24">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">Thank you for your order!</h1>
      <Suspense fallback={<div className="mx-auto mt-4 h-5 w-64 animate-pulse rounded bg-stone-100" />}>
        <SuccessDetails searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SuccessDetails({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const [params, signedIn, reward] = await Promise.all([searchParams, isSignedIn(), getLoyaltyReward()]);
  const order = typeof params.order === "string" ? params.order : null;

  return (
    <>
      {order && (
        <p className="mt-4 text-stone-600">
          Your order number is <strong className="font-semibold text-stone-900">#{order}</strong>.
        </p>
      )}
      <p className="mt-2 text-sm text-stone-500">We&apos;ve emailed you a confirmation with the details.</p>
      {reward && <RewardNotice reward={reward} />}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
          Continue shopping
        </Link>
        {signedIn ? (
          <Link href={routes.account} className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold hover:border-stone-900">
            View my orders
          </Link>
        ) : (
          <Link href={routes.register} className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold hover:border-stone-900">
            Create an account
          </Link>
        )}
      </div>
    </>
  );
}

/**
 * Loyalty reward news right after placing an order:
 * - just placed the 3rd order → "You've unlocked 30% off" with the code
 * - still has an unused code → a reminder
 * - not there yet → how many more orders to go
 */
function RewardNotice({ reward }: { reward: LoyaltyReward }) {
  const percent = Math.round(reward.discount_percent);

  if (reward.status === "AVAILABLE" && reward.coupon_code) {
    const justUnlocked = reward.orders_placed === reward.orders_required;
    return (
      <div className="mt-8 rounded-2xl border border-accent/30 bg-accent-soft p-6 text-left">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
          {justUnlocked ? "🎉 Reward unlocked" : "Your loyalty reward"}
        </p>
        <h2 className="mt-1 text-lg font-bold">
          {justUnlocked
            ? `That was order number ${reward.orders_required}: here's ${percent}% off your next one`
            : `You still have ${percent}% off waiting`}
        </h2>
        <p className="mt-1 text-sm text-stone-700">Use this code at checkout. It&apos;s just for you and works once.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="rounded-xl border border-dashed border-stone-400 bg-white px-4 py-2 font-mono text-base font-semibold tracking-wider">
            {reward.coupon_code}
          </span>
          <CopyCodeButton code={reward.coupon_code} />
        </div>
        <p className="mt-3 text-xs text-stone-500">You can find it any time in My account.</p>
      </div>
    );
  }

  if (reward.status === "LOCKED") {
    const left = Math.max(reward.orders_required - reward.orders_placed, 0);
    if (left === 0) return null;
    return (
      <p className="mt-6 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700">
        {left === 1 ? "Just 1 more order" : `${left} more orders`} to unlock{" "}
        <strong className="font-semibold">{percent}% off</strong> your next purchase.
      </p>
    );
  }

  return null;
}
