import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import CheckoutSteps from "@/components/checkout/CheckoutSteps";
import OrderSummary from "@/components/checkout/OrderSummary";
import { getCheckoutCart } from "@/lib/cart-data";
import { getAddressDefaults, getCountries } from "@/lib/checkout-data";
import { isSignedIn } from "@/lib/customer";
import { routes } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout" };

/**
 * /checkout
 *
 * Server side: load the cart (with addresses, delivery and payment options),
 * the country list and, for customers, their saved address, then hand it all
 * to the interactive <CheckoutSteps>. Cookie-dependent, so inside <Suspense>.
 */
export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>
        <Link href={routes.cart} className="text-sm text-stone-500 underline-offset-2 hover:text-stone-900 hover:underline">
          ← Back to bag
        </Link>
      </div>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent />
      </Suspense>
    </div>
  );
}

async function CheckoutContent() {
  const [cart, signedIn, countries, defaults] = await Promise.all([
    getCheckoutCart(),
    isSignedIn(),
    getCountries(),
    getAddressDefaults(),
  ]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-stone-300 px-6 py-16 text-center">
        <p className="text-lg font-medium">Your bag is empty.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
      <CheckoutSteps cart={cart} signedIn={signedIn} countries={countries} defaults={defaults} />
      <OrderSummary cart={cart} />
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="h-96 animate-pulse rounded-2xl bg-stone-100" />
        <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
        <div className="h-16 animate-pulse rounded-2xl bg-stone-100" />
      </div>
      <div className="h-80 animate-pulse rounded-2xl bg-stone-100" />
    </div>
  );
}
