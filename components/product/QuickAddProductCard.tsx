import Image from "next/image";
import Link from "next/link";
import QuickAddButton from "@/components/cart/QuickAddButton";
import ProductOptionsHint from "@/components/product/ProductOptionsHint";
import StarRating from "@/components/product/StarRating";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";

/**
 * Product card with a "Quick add" button over the image.
 *
 * Unlike ProductCard, the whole card is NOT one big <Link>, because a button
 * inside a link is invalid HTML. The image and the name are links; the button sits beside them.
 *
 * Desktop: the button slides up when you hover the card.
 * Phones/tablets (no hover): the button is always visible.
 */
export default function QuickAddProductCard({
  product,
  preload = false,
  featured = false,
  badge,
  square = false,
}: {
  product: ProductSummary;
  preload?: boolean;
  /** Large version: fills its grid cell (e.g. the big tile in "Trending now"). */
  featured?: boolean;
  /** Small tag over the photo, e.g. "New". */
  badge?: string;
  /** Square photo instead of the taller 4:5 one, for wide full-width rows (New arrivals). */
  square?: boolean;
}) {
  const { regular_price, final_price, discount } = product.price_range.minimum_price;
  const percentOff = Math.round(discount?.percent_off ?? 0);
  const imageUrl = product.small_image?.url;
  const href = routes.product(product.url_key);
  // Configurable products need a size picked first, so send shoppers to the product page.
  const needsOptions = product.__typename === "ConfigurableProduct";

  return (
    <article className={`group relative flex flex-col ${featured ? "h-full" : ""}`}>
      <div
        className={`relative overflow-hidden rounded-2xl bg-stone-100 transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-xl motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 ${
          featured ? "aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1" : square ? "aspect-square" : "aspect-[4/5]"
        }`}
      >
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          {isRealImage(imageUrl) ? (
            <Image
              src={imageUrl}
              alt=""
              fill
              sizes={featured ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 200px, (min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw"}
              preload={preload}
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-sm text-stone-400">No image</span>
          )}
        </Link>

        {(badge || percentOff > 0) && (
          <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
            {badge && (
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-stone-900 shadow-sm">
                {badge}
              </span>
            )}
            {percentOff > 0 && (
              <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
                −{percentOff}%
              </span>
            )}
          </div>
        )}

        <div className="absolute inset-x-3 bottom-3 transition-all duration-300 ease-out lg:translate-y-3 lg:opacity-0 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
          {needsOptions ? (
            <Link
              href={href}
              className="flex w-full items-center justify-center rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-stone-900 shadow-lg transition-colors hover:bg-stone-900 hover:text-white"
            >
              Choose size
            </Link>
          ) : (
            <QuickAddButton sku={product.sku} productName={product.name} />
          )}
        </div>
      </div>

      <div className={`mt-4 flex flex-col ${featured ? "" : "flex-1"}`}>
        <h3 className={`line-clamp-2 text-stone-900 ${featured ? "text-lg font-semibold sm:text-xl" : "text-sm font-medium"}`}>
          <Link href={href} className="transition-colors hover:text-accent">
            {product.name}
          </Link>
        </h3>
        {(product.review_count ?? 0) > 0 && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <StarRating percent={product.rating_summary ?? 0} size={13} />
            <span className="text-xs text-stone-500">({product.review_count})</span>
          </div>
        )}
        <p className={`mt-1.5 flex items-baseline gap-2 ${featured ? "text-base" : "text-sm"}`}>
          <span className={percentOff > 0 ? "font-semibold text-red-600" : "font-semibold text-stone-900"}>
            {formatPrice(final_price)}
          </span>
          {percentOff > 0 && (
            <span className="text-stone-400 line-through">{formatPrice(regular_price)}</span>
          )}
        </p>
        <ProductOptionsHint product={product} />
      </div>
    </article>
  );
}
