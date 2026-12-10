import { Suspense } from "react";
import { notFound, unstable_rethrow } from "next/navigation";
import type { Metadata } from "next";
import { getProductByUrlKey } from "@/lib/catalog";
import { site } from "@/lib/site";
import ProductBreadcrumbs from "@/components/product/ProductBreadcrumbs";
import ProductGallery from "@/components/product/ProductGallery";
import ProductInfo from "@/components/product/ProductInfo";
import RelatedProducts from "@/components/product/RelatedProducts";
import ProductReviews, { RatingSummaryLink } from "@/components/product/ProductReviews";
import WishlistButton from "@/components/wishlist/WishlistButton";
import { VariantImageProvider } from "@/components/product/VariantImageContext";
import LowStockNote from "@/components/product/LowStockNote";
import RecentlyViewed, { TrackProductView } from "@/components/product/RecentlyViewed";
import { isSignedIn } from "@/lib/customer";
import { getWishlist } from "@/lib/wishlist";

/*
 * Product Detail Page (PDP).
 *
 * URL: /product/trail-running-shoes
 *      [slug] = "trail-running-shoes" (the product's url_key in Magento)
 *
 * Unlike the category page which has hundreds of filter combinations (not cached),
 * the PDP is cacheable: every visitor sees the same product data.
 * So we use "use cache" in getProductByUrlKey() and in generateMetadata().
 */

/* ------------------------------------------------------------------ */
/* Metadata (browser tab title + SEO)                                  */
/* ------------------------------------------------------------------ */

export async function generateMetadata(
  props: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  "use cache";
  const { slug } = await props.params;
  const product = await getProductByUrlKey(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.meta_title || product.name,
    description:
      product.meta_description ||
      `Buy ${product.name} at ${site.name}. ${site.description}`,
  };
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

/**
 * The page reads `params` (runtime data), so it must be inside <Suspense>.
 * But unlike the category page, the product data itself IS cached, so the
 * content loads very fast — the skeleton barely shows.
 */
export default function ProductPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductContent paramsPromise={props.params} />
    </Suspense>
  );
}

/* ------------------------------------------------------------------ */
/* Product content (inside <Suspense>)                                 */
/* ------------------------------------------------------------------ */

async function ProductContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const product = await getProductByUrlKey(slug);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductBreadcrumbs product={product} />

      {/* Main layout: gallery on left, info on right.
          The provider lets the colour picker swap the gallery photos. */}
      <VariantImageProvider>
      <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:gap-x-12">
        <ProductGallery
          images={product.media_gallery}
          productName={product.name}
        />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            {product.name}
          </h1>
          <div className="mt-2 h-5">
            <Suspense fallback={null}>
              <RatingSummaryLink sku={product.sku} />
            </Suspense>
          </div>
          <div className="mt-4">
            <ProductInfo
              product={product}
              stockNote={
                <Suspense fallback={null}>
                  <LowStockNote sku={product.sku} />
                </Suspense>
              }
              wishlistButton={
                <Suspense
                  fallback={<WishlistButton sku={product.sku} productName={product.name} signedIn={false} initialSaved={false} disabled />}
                >
                  <PdpWishlistButton sku={product.sku} productName={product.name} />
                </Suspense>
              }
            />
          </div>
        </div>
      </div>
      </VariantImageProvider>

      {/* Reviews (own Suspense: the product shows first, reviews stream in) */}
      <Suspense fallback={<div className="mt-20 h-64 animate-pulse rounded-2xl bg-stone-50" />}>
        <ProductReviews sku={product.sku} productName={product.name} />
      </Suspense>

      {/* Related products */}
      <RelatedProducts products={product.related_products ?? []} />

      {/* Recently viewed (from this browser's history; hidden until there is some) */}
      <TrackProductView sku={product.sku} />
      <RecentlyViewed excludeSku={product.sku} className="mt-20 border-t border-stone-200 pt-12" />
    </div>
  );
}

/** Reads cookies (who's signed in, what's saved), so it streams in behind Suspense. */
async function PdpWishlistButton({ sku, productName }: { sku: string; productName: string }) {
  const signedIn = await isSignedIn();
  let saved = false;
  if (signedIn) {
    try {
      saved = !!(await getWishlist())?.items.some((i) => i.product.sku === sku);
    } catch (error) {
      unstable_rethrow(error);
      console.warn("[pdp] wishlist unavailable:", error);
    }
  }
  return <WishlistButton sku={sku} productName={productName} signedIn={signedIn} initialSaved={saved} />;
}

/* ------------------------------------------------------------------ */
/* Loading skeleton                                                    */
/* ------------------------------------------------------------------ */

function ProductPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb skeleton */}
      <div className="flex gap-2">
        <div className="h-4 w-12 animate-pulse rounded bg-stone-200" />
        <div className="h-4 w-4 text-stone-300">›</div>
        <div className="h-4 w-24 animate-pulse rounded bg-stone-200" />
        <div className="h-4 w-4 text-stone-300">›</div>
        <div className="h-4 w-32 animate-pulse rounded bg-stone-200" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:gap-x-12">
        {/* Gallery skeleton */}
        <div>
          <div className="aspect-square animate-pulse rounded-2xl bg-stone-100" />
          <div className="mt-4 flex gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 w-20 animate-pulse rounded-xl bg-stone-100"
              />
            ))}
          </div>
        </div>
        {/* Info skeleton */}
        <div>
          <div className="h-8 w-3/4 animate-pulse rounded bg-stone-200" />
          <div className="mt-6 h-10 w-32 animate-pulse rounded bg-stone-200" />
          <div className="mt-6 space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-stone-100" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-stone-100" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-stone-100" />
          </div>
          <div className="mt-8 h-14 w-48 animate-pulse rounded-full bg-stone-200" />
        </div>
      </div>
    </div>
  );
}
