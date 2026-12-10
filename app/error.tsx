"use client"; // Error pages must run in the browser so the "Try again" button can work

import { useEffect } from "react";

/**
 * Shown instead of the page if something throws while rendering —
 * for example, Magento is down or a GraphQL query fails.
 * The header and footer stay visible because they live in layout.tsx.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-stone-900">Something went wrong</h1>
      <p className="mt-3 text-stone-600">
        We couldn&apos;t load this page. The store may be temporarily unavailable.
      </p>
      <button
        onClick={() => retry()}
        className="mt-8 rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
      >
        Try again
      </button>
    </div>
  );
}
