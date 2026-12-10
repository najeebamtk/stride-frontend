import Link from "next/link";

/** Shown for a URL that's neither a storefront page nor an enabled Magento CMS page. */
export default function PageNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-stone-900">Page not found</h1>
      <p className="mt-3 text-stone-600">
        We couldn&apos;t find that page. It may have moved, or the link may be wrong.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
        >
          Back to home
        </Link>
        <Link
          href="/contact-us"
          className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold text-stone-900 hover:border-stone-900"
        >
          Contact us
        </Link>
      </div>
    </div>
  );
}
