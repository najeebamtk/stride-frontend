import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getCategoryByPath,
  getCategoryProducts,
  collectCategoryIds,
} from "@/lib/catalog";
import { site } from "@/lib/site";
import Breadcrumbs from "@/components/category/Breadcrumbs";
import SubcategoryChips from "@/components/category/SubcategoryChips";
import FilterSidebar from "@/components/category/FilterSidebar";
import SortDropdown from "@/components/category/SortDropdown";
import Pagination from "@/components/category/Pagination";
import ProductCard from "@/components/product/ProductCard";

/*
 * URL structure: /category/mens-shoes        → slug = ["mens-shoes"]
 *                /category/mens-shoes/sneakers → slug = ["mens-shoes", "sneakers"]
 */

/* ------------------------------------------------------------------ */
/* Metadata                                                            */
/* ------------------------------------------------------------------ */

export async function generateMetadata(
  props: { params: Promise<{ slug: string[] }> },
): Promise<Metadata> {
  "use cache";
  const { slug } = await props.params;
  const urlPath = slug.join("/");
  const category = await getCategoryByPath(urlPath);
  if (!category) return { title: "Category not found" };
  return {
    title: category.meta_title || category.name,
    description: category.meta_description || `Shop ${category.name} at ${site.name}`,
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function CategoryPage(props: {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<Record<string, string>>;
}) {
  return (
    <Suspense fallback={<CategoryPageSkeleton />}>
      <CategoryContent
        paramsPromise={props.params}
        searchParamsPromise={props.searchParams}
      />
    </Suspense>
  );
}

/* ------------------------------------------------------------------ */
/* Category content                                                    */
/* ------------------------------------------------------------------ */

async function CategoryContent({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: Promise<{ slug: string[] }>;
  searchParamsPromise: Promise<Record<string, string>>;
}) {
  const [{ slug }, searchParams] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
  ]);

  const urlPath = slug.join("/");
  const category = await getCategoryByPath(urlPath);
  if (!category) notFound();

  const page = Math.max(1, Number(searchParams.page) || 1);
  const sort = searchParams.sort || "position-ASC";

  const filters: Record<string, string> = {};
  for (const [key, val] of Object.entries(searchParams)) {
    if (key !== "page" && key !== "sort" && val) {
      filters[key] = val;
    }
  }

  const categoryIds = collectCategoryIds(category);
  const result = await getCategoryProducts(categoryIds, { page, sort, filters });
  const basePath = `/category/${urlPath}`;

  // "Showing 1–12 of 25" — derived from Magento's page_info, display only.
  const { current_page, page_size } = result.page_info;
  const firstItem = result.total_count === 0 ? 0 : (current_page - 1) * page_size + 1;
  const lastItem = Math.min(current_page * page_size, result.total_count);
  const activeFilterCount = Object.keys(filters).length;
  const currency = result.items[0]?.price_range.minimum_price.final_price.currency;

  const sidebar = (
    <FilterSidebar
      aggregations={result.aggregations}
      activeFilters={filters}
      basePath={basePath}
      sort={sort}
      currency={currency}
    />
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      {/* Breadcrumbs */}
      <Breadcrumbs category={category} />

      {/* Heading */}
      <header className="mt-6 lg:mt-8">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
            {category.name}
          </h1>
          <span className="text-sm tabular-nums text-stone-500">
            {result.total_count} {result.total_count === 1 ? "product" : "products"}
          </span>
        </div>
        {category.description && (
          <div
            className="mt-3 max-w-2xl text-[15px] leading-relaxed text-stone-600"
            dangerouslySetInnerHTML={{ __html: category.description }}
          />
        )}
      </header>

      {/* Subcategory chips */}
      {(category.children?.length ?? 0) > 0 && (
        <div className="mt-6">
          <SubcategoryChips>{category.children ?? []}</SubcategoryChips>
        </div>
      )}

      {/* Main grid: sidebar + products */}
      <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-6 lg:mt-10 lg:grid-cols-[232px_1fr]">
        {/* Sidebar (desktop) — stays in view while the grid scrolls */}
        <div className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6 pr-2">
            {sidebar}
          </div>
        </div>

        {/* Products */}
        <div className="min-w-0">
          {/* Toolbar */}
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
            <SortDropdown current={sort} />
          </div>

          {/* Filters (mobile/tablet) — same links as the sidebar, in a native disclosure */}
          {result.aggregations.length > 0 && (
            <details className="group mt-4 rounded-xl border border-stone-200 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-stone-900 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 6h16M7 12h10M10 18h4" />
                  </svg>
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
              <p className="mt-1 text-sm text-stone-500">
                Try removing a filter or browsing another category.
              </p>
              {activeFilterCount > 0 && (
                <Link
                  href={basePath}
                  className="mt-6 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
                >
                  Clear all filters
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
              {result.items.map((product, i) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  preload={i < 3}
                />
              ))}
            </div>
          )}

          <Pagination
            pageInfo={result.page_info}
            basePath={basePath}
            searchParams={searchParams}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Skeleton                                                            */
/* ------------------------------------------------------------------ */

function CategoryPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      {/* Breadcrumbs */}
      <div className="flex gap-2">
        <div className="h-4 w-12 animate-pulse rounded bg-stone-200" />
        <div className="h-4 w-4 text-stone-300">›</div>
        <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
      </div>
      {/* Heading */}
      <div className="mt-6 h-10 w-64 animate-pulse rounded bg-stone-200 lg:mt-8" />
      <div className="mt-6 flex gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-stone-100" />
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-6 lg:mt-10 lg:grid-cols-[232px_1fr]">
        {/* Sidebar skeleton */}
        <div className="hidden space-y-6 lg:block">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <div className="h-4 w-20 animate-pulse rounded bg-stone-200" />
              <div className="h-3 w-32 animate-pulse rounded bg-stone-100" />
              <div className="h-3 w-28 animate-pulse rounded bg-stone-100" />
              <div className="h-3 w-24 animate-pulse rounded bg-stone-100" />
            </div>
          ))}
        </div>
        {/* Product grid skeleton */}
        <div>
          <div className="flex items-center justify-between border-b border-stone-200 pb-4">
            <div className="h-4 w-32 animate-pulse rounded bg-stone-100" />
            <div className="h-10 w-48 animate-pulse rounded-full bg-stone-200" />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i}>
                <div className="aspect-[4/5] animate-pulse rounded-xl bg-stone-100" />
                <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-stone-200" />
                <div className="mt-2 h-4 w-1/4 animate-pulse rounded bg-stone-200" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
