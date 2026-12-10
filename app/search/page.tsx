import { Suspense, type ReactNode } from "react";
import Form from "next/form";
import Link from "next/link";
import type { Metadata } from "next";
import { searchProducts } from "@/lib/catalog";
import { routes } from "@/lib/format";
import { SEARCH_SORT_OPTIONS } from "@/lib/sort-options";
import FilterSidebar from "@/components/category/FilterSidebar";
import SortDropdown from "@/components/category/SortDropdown";
import Pagination from "@/components/category/Pagination";
import ProductCard from "@/components/product/ProductCard";

/*
 * /search?q=sneaker — Magento's catalogsearch/result/?q=… page.
 *
 * Same building blocks as a category page (filters, sort, pagination), but the
 * product list comes from products(search: "…") instead of a category ID.
 * Everything lives in the URL, so a search can be bookmarked or shared.
 */

export const metadata: Metadata = { title: "Search" };

const DEFAULT_SORT = SEARCH_SORT_OPTIONS[0].key;

export default function SearchPage(props: { searchParams: Promise<Record<string, string>> }) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}

async function SearchContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string>>;
}) {
  const searchParams = await searchParamsPromise;
  const q = (searchParams.q ?? "").trim();

  if (!q) {
    return (
      <Shell>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">Search</h1>
        <p className="mt-2 text-stone-500">What are you looking for?</p>
        <SearchAgain className="mt-6 max-w-xl" />
      </Shell>
    );
  }

  const page = Math.max(1, Number(searchParams.page) || 1);
  const sort = searchParams.sort || DEFAULT_SORT;
  const filters: Record<string, string> = {};
  for (const [key, val] of Object.entries(searchParams)) {
    if (key !== "q" && key !== "page" && key !== "sort" && val) filters[key] = val;
  }

  const result = await searchProducts(q, { page, sort, filters });

  const { current_page, page_size } = result.page_info;
  const firstItem = result.total_count === 0 ? 0 : (current_page - 1) * page_size + 1;
  const lastItem = Math.min(current_page * page_size, result.total_count);
  const activeFilterCount = Object.keys(filters).length;
  const currency = result.items[0]?.price_range.minimum_price.final_price.currency;

  // Nothing at all for this word (not just "nothing with these filters").
  if (result.total_count === 0 && activeFilterCount === 0) {
    return (
      <Shell>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          No results for “{q}”
        </h1>
        <p className="mt-2 text-stone-500">Check the spelling, use fewer words, or try something more general like “sneakers” or “boots”.</p>
        <SearchAgain defaultValue={q} className="mt-6 max-w-xl" />
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
        >
          Back to home
        </Link>
      </Shell>
    );
  }

  const sidebar = (
    <FilterSidebar
      aggregations={result.aggregations}
      activeFilters={filters}
      basePath={routes.search}
      sort={sort}
      currency={currency}
      keepParams={{ q }}
      defaultSort={DEFAULT_SORT}
    />
  );

  return (
    <Shell>
      <header>
        <p className="text-sm text-stone-500">Search results for</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">“{q}”</h1>
          <span className="text-sm tabular-nums text-stone-500">
            {result.total_count} {result.total_count === 1 ? "product" : "products"}
          </span>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-6 lg:mt-10 lg:grid-cols-[232px_1fr]">
        <div className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6 pr-2">{sidebar}</div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
            <p className="text-sm text-stone-500" aria-live="polite">
              {result.total_count > 0 ? (
                <>
                  Showing{" "}
                  <span className="font-medium tabular-nums text-stone-900">
                    {firstItem}–{lastItem}
                  </span>{" "}
                  of <span className="tabular-nums">{result.total_count}</span>
                </>
              ) : (
                "No results"
              )}
            </p>
            {/* key: a new search starts with a fresh dropdown */}
            <SortDropdown key={q} current={sort} options={SEARCH_SORT_OPTIONS} />
          </div>

          {result.aggregations.length > 0 && (
            <details className="group mt-4 rounded-xl border border-stone-200 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-stone-900 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-stone-400 transition-transform group-open:rotate-180">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="border-t border-stone-200 px-4 py-5">{sidebar}</div>
            </details>
          )}

          {result.items.length === 0 ? (
            <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-stone-300 px-6 py-20 text-center">
              <p className="text-base font-medium text-stone-900">No products match these filters</p>
              <p className="mt-1 text-sm text-stone-500">Try removing a filter.</p>
              <Link
                href={`${routes.search}?q=${encodeURIComponent(q)}`}
                className="mt-6 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-700"
              >
                Clear all filters
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
              {result.items.map((product, i) => (
                <ProductCard key={product.id} product={product} preload={i < 3} />
              ))}
            </div>
          )}

          <Pagination pageInfo={result.page_info} basePath={routes.search} searchParams={searchParams} />
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-10">{children}</div>;
}

/** A big search field on the page itself (empty and no-results states, and mobile). */
function SearchAgain({ defaultValue = "", className = "" }: { defaultValue?: string; className?: string }) {
  return (
    <Form action={routes.search} className={`flex gap-2 ${className}`}>
      <label htmlFor="search-page-input" className="sr-only">Search products</label>
      <input
        id="search-page-input"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Search shoes…"
        autoFocus
        className="h-12 flex-1 rounded-full border border-stone-300 bg-white px-5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
      />
      <button type="submit" className="h-12 rounded-full bg-stone-900 px-6 text-sm font-semibold text-white hover:bg-stone-700">
        Search
      </button>
    </Form>
  );
}

function SearchSkeleton() {
  return (
    <Shell>
      <div className="h-4 w-28 animate-pulse rounded bg-stone-100" />
      <div className="mt-2 h-10 w-64 animate-pulse rounded bg-stone-200" />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:ml-[280px]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] animate-pulse rounded-xl bg-stone-100" />
            <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-stone-200" />
            <div className="mt-2 h-4 w-1/4 animate-pulse rounded bg-stone-200" />
          </div>
        ))}
      </div>
    </Shell>
  );
}
