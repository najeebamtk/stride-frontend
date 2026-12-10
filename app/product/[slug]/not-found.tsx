import Link from "next/link";

/** Shown when a visitor types a product URL that doesn't exist in Magento. */
export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-stone-900">Product not found</h1>
      <p className="mt-3 text-stone-600">
        We couldn&apos;t find that product. It may have been removed or renamed.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
      >
        Back to home
      </Link>
    </div>
  );
}
