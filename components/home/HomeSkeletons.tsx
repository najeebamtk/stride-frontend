/**
 * Grey placeholder shapes shown inside <Suspense> while a section's Magento data loads.
 * Each one matches its section's layout — same width, padding, background band and
 * card size — so the page doesn't jump when the real data arrives.
 */

/** Same width and side padding as every homepage section (and the header). */
const container = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

/** Four cards across on laptops, matching PRODUCT_ITEM_WIDTH in ProductCarousel. */
const cardWidth = "w-[72%] shrink-0 sm:w-[44%] md:w-[31%] lg:w-[23%]";

function HeadingSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-3 w-24 rounded bg-stone-200" />
      <div className="mt-3 h-8 w-56 rounded bg-stone-200" />
    </div>
  );
}

function ProductSkeleton({ square = false }: { square?: boolean }) {
  return (
    <div className="animate-pulse">
      <div className={`${square ? "aspect-square" : "aspect-[4/5]"} rounded-2xl bg-stone-200`} />
      <div className="mt-4 h-4 w-3/4 rounded bg-stone-200" />
      <div className="mt-2 h-4 w-1/3 rounded bg-stone-200" />
    </div>
  );
}

/** Matches "Shop by category": a row of tall cards on a light band. */
export function CategoryCardsSkeleton() {
  return (
    <section className="bg-stone-50">
      <div className={`${container} py-16 lg:py-20`}>
        <HeadingSkeleton />
        <div className="mt-10 flex gap-4 overflow-hidden sm:gap-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`${cardWidth} aspect-[3/4] animate-pulse rounded-2xl bg-stone-200`} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function OfferBannerSkeleton() {
  return <section className="h-[440px] animate-pulse bg-dark lg:h-[420px]" />;
}

/**
 * Matches a product row ("New arrivals", "Trending now", "Recently viewed").
 * `band` draws the light background used by the sections that sit on one.
 */
export function CarouselSkeleton({ band = false, fullWidth = false }: { band?: boolean; fullWidth?: boolean }) {
  // fullWidth: for sections that span the screen like the hero (New arrivals).
  const width = fullWidth ? "w-full px-4 sm:px-6 lg:px-8" : container;
  return (
    <section className={band ? "bg-stone-50" : ""}>
      <div className={`${width} py-16 lg:py-20`}>
        <HeadingSkeleton />
        <div className="mt-10 flex gap-4 overflow-hidden sm:gap-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={cardWidth}>
              <ProductSkeleton square={fullWidth} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
