"use client";

import { useEffect, useState } from "react";
import ProductCarousel from "@/components/home/ProductCarousel";
import SectionHeading from "@/components/home/SectionHeading";
import QuickAddProductCard from "@/components/product/QuickAddProductCard";
import {
  RECENTLY_VIEWED_EVENT,
  addRecentlyViewed,
  clearRecentlyViewed,
  getRecentlyViewed,
} from "@/lib/recently-viewed";
import { fetchRecentlyViewed } from "@/lib/recently-viewed-actions";
import type { ProductSummary } from "@/lib/types";

/** Put on the product page: remembers that this product was viewed. Renders nothing. */
export function TrackProductView({ sku }: { sku: string }) {
  useEffect(() => {
    addRecentlyViewed(sku);
  }, [sku]);
  return null;
}

/**
 * "Recently viewed" carousel. Reads the SKU list from localStorage, then asks
 * the server for current product data. Shows nothing until there's history,
 * so first-time visitors never see an empty section.
 */
export default function RecentlyViewed({
  excludeSku,
  className = "",
}: {
  /** On a product page, leave out the product being viewed. */
  excludeSku?: string;
  className?: string;
}) {
  const [products, setProducts] = useState<ProductSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const skus = getRecentlyViewed().filter((s) => s !== excludeSku);
      if (skus.length === 0) {
        setProducts([]);
        return;
      }
      const result = await fetchRecentlyViewed(skus);
      if (!cancelled) setProducts(result);
    }
    load();
    const onChange = () => load();
    window.addEventListener(RECENTLY_VIEWED_EVENT, onChange);
    return () => {
      cancelled = true;
      window.removeEventListener(RECENTLY_VIEWED_EVENT, onChange);
    };
  }, [excludeSku]);

  if (products.length === 0) return null;

  return (
    <section aria-label="Recently viewed" className={className}>
      <ProductCarousel
        label="Recently viewed products"
        heading={
          <SectionHeading
            eyebrow="Your history"
            title="Recently viewed"
            description="Styles you looked at on this device."
          >
            <button
              type="button"
              onClick={clearRecentlyViewed}
              className="text-sm text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline"
            >
              Clear history
            </button>
          </SectionHeading>
        }
      >
        {products.map((product) => (
          <QuickAddProductCard key={product.id} product={product} />
        ))}
      </ProductCarousel>
    </section>
  );
}
