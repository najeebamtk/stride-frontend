import Link from "next/link";
import type { Aggregation } from "@/lib/types";

/**
 * Layered navigation: price ranges, size, colour…
 *
 * Each filter value is a plain <Link> that adds or removes the attribute from
 * the URL's search params. No JavaScript needed: clicking a link reloads the
 * server component with the new filters. This is the same approach Magento
 * uses: each filter option is just a URL.
 *
 * "Active filters" (the visitor has already picked) get a ✕ link that removes them.
 * Options render with a checkbox-style indicator so they read as selectable.
 */
export default function FilterSidebar({
  aggregations,
  activeFilters,
  basePath,
  sort,
  currency,
  keepParams = {},
  defaultSort = "position-ASC",
}: {
  /** Params every filter link must keep, e.g. { q: "sneaker" } on the search page. */
  keepParams?: Record<string, string>;
  /** The sort that doesn't need to be in the URL. */
  defaultSort?: string;
  aggregations: Aggregation[];
  /** Currently applied filters from the URL, e.g. { price: "50_100", color: "12" } */
  activeFilters: Record<string, string>;
  /** The current page path without query string, e.g. /category/mens-shoes */
  basePath: string;
  sort: string;
  /** Store currency, only used to display price ranges as "$0 – $100". */
  currency?: string;
}) {
  if (aggregations.length === 0) return null;

  /** Display-only: "0-100" → "$0 – $100", "200-*" → "$200 & above". */
  function displayLabel(attr: string, label: string): string {
    if (attr !== "price") return label;
    const m = /^(\d+(?:\.\d+)?)\s*[-_]\s*(\d+(?:\.\d+)?|\*)$/.exec(label.trim());
    if (!m) return label;
    const fmt = (n: string) =>
      currency
        ? new Intl.NumberFormat("en-US", {
            style: "currency",
            currency,
            maximumFractionDigits: 0,
          }).format(Number(n))
        : n;
    return m[2] === "*" ? `${fmt(m[1])} & above` : `${fmt(m[1])} – ${fmt(m[2])}`;
  }

  function buildUrl(
    attr: string,
    value: string | null,
    currentFilters: Record<string, string>,
  ): string {
    const params = new URLSearchParams(keepParams);
    for (const [key, val] of Object.entries(currentFilters)) {
      if (key === attr) continue; // we'll add or remove it below
      params.set(key, val);
    }
    if (value !== null) params.set(attr, value);
    if (sort && sort !== defaultSort) params.set("sort", sort);
    // Always go back to page 1 when changing a filter.
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  const hasActive = Object.keys(activeFilters).length > 0;
  const keepQs = new URLSearchParams(keepParams).toString();
  const clearAllUrl = keepQs ? `${basePath}?${keepQs}` : basePath;

  return (
    <aside aria-label="Product filters" className="text-sm">
      <div className="flex items-center justify-between pb-4">
        <h2 className="text-base font-semibold text-stone-900">Filters</h2>
        {hasActive && (
          <Link
            href={clearAllUrl}
            className="text-xs font-medium text-stone-500 underline-offset-4 transition-colors hover:text-stone-900 hover:underline"
          >
            Clear all
          </Link>
        )}
      </div>

      {/* Active filters summary */}
      {hasActive && (
        <div className="flex flex-wrap gap-2 border-t border-stone-200 py-5">
          {Object.entries(activeFilters).map(([attr, val]) => {
            // Find the human-readable label for this value.
            const agg = aggregations.find((a) => a.attribute_code === attr);
            const optLabel = displayLabel(
              attr,
              agg?.options.find((o) => o.value === val)?.label ?? val,
            );
            return (
              <Link
                key={attr}
                href={buildUrl(attr, null, activeFilters)}
                aria-label={`Remove ${agg?.label ?? attr} filter: ${optLabel}`}
                className="group inline-flex items-center gap-1.5 rounded-full bg-stone-900 py-1.5 pl-3 pr-2 text-xs font-medium text-white transition-colors hover:bg-stone-700"
              >
                <span>
                  {agg?.label && <span className="text-stone-400">{agg.label}: </span>}
                  {optLabel}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="opacity-70 group-hover:opacity-100">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </Link>
            );
          })}
        </div>
      )}

      {aggregations.map((agg) => (
        <section key={agg.attribute_code} className="border-t border-stone-200 py-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-900">
            {agg.label}
          </h3>
          <ul className="space-y-0.5">
            {agg.options
              .filter((opt) => opt.count > 0)
              .map((opt) => {
                const isActive = activeFilters[agg.attribute_code] === opt.value;
                return (
                  <li key={opt.value}>
                    <Link
                      href={
                        isActive
                          ? buildUrl(agg.attribute_code, null, activeFilters)
                          : buildUrl(agg.attribute_code, opt.value, activeFilters)
                      }
                      aria-current={isActive ? "true" : undefined}
                      className={`group -mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stone-900 ${
                        isActive ? "font-medium text-stone-900" : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      {/* Checkbox-style indicator */}
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          isActive
                            ? "border-stone-900 bg-stone-900 text-white"
                            : "border-stone-300 bg-white group-hover:border-stone-500"
                        }`}
                      >
                        {isActive && (
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        )}
                      </span>
                      <span className="flex-1">{displayLabel(agg.attribute_code, opt.label)}</span>
                      <span className="text-xs tabular-nums text-stone-400">{opt.count}</span>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </aside>
  );
}
