import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import QuickAddProductCard from "@/components/product/QuickAddProductCard";
import { getAllShoes } from "@/lib/catalog";
import { routes } from "@/lib/format";

/*
 * /products — "Shop all": every shoe in the catalogue, newest first.
 *
 * This is where the homepage's "View all" links go. For filtering and sorting,
 * shoppers use a category page (/category/mens-shoes…) or search.
 */

export const metadata: Metadata = {
  title: "Shop all shoes",
  description: "Every sneaker, formal shoe, boot and sandal in the store.",
};

export default function AllProductsPage() {
  return (
    <div>
      <header className="border-b border-stone-200 bg-stone-50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="hover:text-stone-900">
                  Home
                </Link>
              </li>
              <li aria-hidden className="text-stone-300">
                /
              </li>
              <li aria-current="page" className="text-stone-700">
                Shop all
              </li>
            </ol>
          </nav>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">Shop all</h1>
          <p className="mt-4 max-w-xl text-lg text-stone-600">
            Every sneaker, formal shoe, boot and sandal we stock, newest first.
          </p>
        </div>
      </header>

      <Suspense fallback={<GridSkeleton />}>
        <AllProducts />
      </Suspense>
    </div>
  );
}

async function AllProducts() {
  const products = await getAllShoes();

  if (products.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="text-stone-600">No products are available right now.</p>
        <Link
          href={routes.search}
          className="mt-6 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700"
        >
          Search instead
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-sm text-stone-500">
        {products.length} {products.length === 1 ? "style" : "styles"}
      </p>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product, index) => (
          <QuickAddProductCard key={product.id} product={product} preload={index < 4} />
        ))}
      </div>
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="h-4 w-20 animate-pulse rounded bg-stone-200" />
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-[4/5] rounded-2xl bg-stone-200" />
            <div className="mt-4 h-4 w-3/4 rounded bg-stone-200" />
            <div className="mt-2 h-4 w-1/3 rounded bg-stone-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
