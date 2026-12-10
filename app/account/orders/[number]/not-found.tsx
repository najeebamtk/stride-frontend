import Link from "next/link";
import { routes } from "@/lib/format";

/** Shown when the order number doesn't exist or belongs to another customer. */
export default function OrderNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-stone-900">Order not found</h1>
      <p className="mt-3 text-stone-600">
        We couldn&apos;t find that order in your account. Check the order number and try again.
      </p>
      <Link
        href={routes.orders}
        className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
      >
        View my orders
      </Link>
    </div>
  );
}
