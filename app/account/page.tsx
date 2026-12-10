import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { signOut } from "@/lib/auth-actions";
import { getCustomer } from "@/lib/customer";
import { formatOrderDate, formatPrice, routes } from "@/lib/format";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";
import LoyaltyRewardCard, { LoyaltyRewardSkeleton } from "@/components/account/LoyaltyRewardCard";
import GiftCardsCard, { GiftCardsSkeleton } from "@/components/account/GiftCardsCard";

export const metadata: Metadata = { title: "My account" };

/**
 * /account — the customer dashboard (like Magento's customer/account page).
 * Guests or expired sessions are sent to the sign-in page.
 */
export default function AccountPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  const customer = await getCustomer();
  if (!customer) redirect(`${routes.login}?redirect=${routes.account}`);

  const orders = customer.orders?.items ?? [];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">My account</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hi, {customer.firstname}</h1>
        </div>
        {/* A plain <form> posting to a Server Action — works even before JavaScript loads. */}
        <form action={signOut}>
          <button type="submit" className="rounded-full border border-stone-300 px-5 py-2 text-sm font-semibold hover:border-stone-900">
            Sign out
          </button>
        </form>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 p-6">
          <h2 className="font-semibold">Contact information</h2>
          <p className="mt-3 text-sm text-stone-700">
            {customer.firstname} {customer.lastname}
          </p>
          <p className="text-sm text-stone-700">{customer.email}</p>
          <p className="mt-3 text-xs text-stone-500">
            Newsletter: {customer.is_subscribed ? "Subscribed" : "Not subscribed"}
          </p>
        </section>

        <section className="rounded-2xl border border-stone-200 p-6">
          <h2 className="font-semibold">Your bag</h2>
          <p className="mt-3 text-sm text-stone-600">
            Items you add while signed in are saved to your account, so they follow you to any device.
          </p>
          <Link href={routes.cart} className="mt-4 inline-block text-sm font-semibold underline underline-offset-2">
            View bag →
          </Link>
        </section>
      </div>

      {/* Own Suspense: the reward is a separate Magento call, so it streams in without holding up the rest. */}
      <Suspense fallback={<LoyaltyRewardSkeleton />}>
        <LoyaltyRewardCard />
      </Suspense>

      {/* Gift cards this customer bought (Codilar_Gifting). Own Suspense for the same reason. */}
      <Suspense fallback={<GiftCardsSkeleton />}>
        <GiftCardsCard />
      </Suspense>

      <section id="orders" className="mt-6 scroll-mt-24 rounded-2xl border border-stone-200 p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-semibold">Recent orders</h2>
          {orders.length > 0 && (
            <Link href={routes.orders} className="text-sm font-semibold underline underline-offset-2">
              View all orders →
            </Link>
          )}
        </div>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">You haven&apos;t placed any orders yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-stone-500">
                <tr>
                  <th className="pb-2 font-medium">Order #</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((order) => (
                  <tr key={order.number}>
                    <td className="py-2.5 font-medium">
                      <Link href={routes.order(order.number)} className="underline underline-offset-2 hover:text-stone-600">
                        {order.number}
                      </Link>
                    </td>
                    <td className="py-2.5 text-stone-600">{formatOrderDate(order.order_date)}</td>
                    <td className="py-2.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="py-2.5 text-right">{formatPrice(order.total.grand_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function AccountSkeleton() {
  return (
    <div>
      <div className="h-8 w-48 animate-pulse rounded bg-stone-200" />
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="h-36 animate-pulse rounded-2xl bg-stone-100" />
        <div className="h-36 animate-pulse rounded-2xl bg-stone-100" />
      </div>
      <div className="mt-6 h-40 animate-pulse rounded-2xl bg-stone-100" />
    </div>
  );
}
