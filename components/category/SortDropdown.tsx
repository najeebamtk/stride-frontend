"use client";

import { useRouter, usePathname } from "next/navigation";
import { SORT_OPTIONS, type SortOption } from "@/lib/sort-options";

/**
 * "Sort by" dropdown — a Client Component.
 *
 * This is the ONLY piece on the category page that runs in the browser.
 * Why: when the visitor picks a new sort, we need to update the URL right away
 * (useRouter), and that needs a click handler → JavaScript → "use client".
 *
 * "use client" does NOT mean the HTML is built in the browser.
 * Next.js still renders it on the server first (like any PHP template), then
 * sends a small JS bundle so the <select> can react to changes.
 *
 * We build the new URL from window.location.search (the current query string)
 * rather than useSearchParams(), because useSearchParams() needs its own
 * <Suspense> boundary to work in Next 16 — simpler to just read the URL directly.
 */
export default function SortDropdown({
  current,
  options = SORT_OPTIONS,
}: {
  current: string;
  /** Category pages use the default list; the search page passes SEARCH_SORT_OPTIONS. */
  options?: readonly SortOption[];
}) {
  const router = useRouter();
  const pathname = usePathname();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    // Read filters (and the search term) from the current URL so they're kept.
    const params = new URLSearchParams(window.location.search);
    const value = e.target.value;
    // The first option is the default, so it doesn't need to be in the URL.
    if (value === options[0].key) {
      params.delete("sort");
    } else {
      params.set("sort", value);
    }
    // Go back to page 1 when sorting changes.
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort" className="text-sm text-stone-500">
        Sort by
      </label>
      <div className="relative">
        <select
          id="sort"
          defaultValue={current}
          onChange={handleChange}
          className="h-10 cursor-pointer appearance-none rounded-full border border-stone-300 bg-white py-0 pl-4 pr-10 text-sm font-medium text-stone-900 transition-colors hover:border-stone-500 focus:border-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/10"
        >
          {options.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}
