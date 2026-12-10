import Image from "next/image";
import Link from "next/link";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import StarRating from "@/components/product/StarRating";
import ProductOptionsHint from "@/components/product/ProductOptionsHint";
import type { ProductSummary } from "@/lib/types";

/**
 * Product card.
 *
 * Design:
 *   - 4:5 image frame filled edge-to-edge with object-cover
 *   - Left-aligned name and price (faster to scan in a multi-column grid)
 *   - Subtle zoom + tint on hover, visible focus ring for keyboard users
 */
export default function ProductCard({
  product,
  preload = false,
}: {
  product: ProductSummary;
  preload?: boolean;
}) {
  const { regular_price, final_price, discount } = product.price_range.minimum_price;
  const onSale = (discount?.percent_off ?? 0) > 0;
  const imageUrl = product.small_image?.url;

  return (
    <Link
      href={routes.product(product.url_key)}
      className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-stone-900"
    >
      {/* Image — consistent 4:5 frame on a neutral backdrop */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-100">
        {isRealImage(imageUrl) ? (
          <Image
            src={imageUrl}
            alt={product.small_image?.label || product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            preload={preload}
            className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-stone-400">
            No image
          </div>
        )}

        {/* Soft overlay on hover so the card feels responsive without moving layout */}
        <div className="pointer-events-none absolute inset-0 bg-stone-900/0 transition-colors duration-300 group-hover:bg-stone-900/[0.04]" />

        {onSale && (
          <span className="absolute left-3 top-3 rounded-md bg-white px-2 py-1 text-xs font-semibold tabular-nums text-red-600 shadow-sm">
            −{Math.round(discount!.percent_off)}%
          </span>
        )}
      </div>

      {/* Product info — left-aligned for easier scanning across a grid */}
      <div className="mt-4 px-0.5">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-stone-900 decoration-stone-400 underline-offset-4 group-hover:underline">
          {product.name}
        </h3>
        {(product.review_count ?? 0) > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <StarRating percent={product.rating_summary ?? 0} size={13} />
            <span className="text-xs text-stone-500">({product.review_count})</span>
          </div>
        )}
        <p className="mt-1.5 flex items-baseline gap-2 text-sm tabular-nums">
          <span className={onSale ? "font-semibold text-red-600" : "font-semibold text-stone-900"}>
            {formatPrice(final_price)}
          </span>
          {onSale && (
            <span className="text-stone-400 line-through">
              <span className="sr-only">Was </span>
              {formatPrice(regular_price)}
            </span>
          )}
        </p>
        <ProductOptionsHint product={product} />
      </div>
    </Link>
  );
}
