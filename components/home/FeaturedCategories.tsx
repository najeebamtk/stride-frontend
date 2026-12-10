import Image from "next/image";
import Link from "next/link";
import ProductCarousel from "@/components/home/ProductCarousel";
import SectionHeading from "@/components/home/SectionHeading";
import { getFeaturedCategories } from "@/lib/catalog";
import { isRealImage, routes } from "@/lib/format";
import type { CategoryWithCover } from "@/lib/types";

/**
 * "Shop by category": one tall image card per top-level category
 * (Men's, Women's, Kids', Unisex…), read live from Magento in admin order.
 *
 * Every category is shown. Four fit across on desktop; when you add more in
 * Magento, the ◀ ▶ arrows switch on (and phones swipe), so a new category is
 * never hidden. Same carousel as "New arrivals".
 *
 * Card image, first one found:
 *   1. the Category Image uploaded in admin (Catalog → Categories → Content)
 *   2. a curated lifestyle photo below, for the original four categories
 *   3. the first product photo in that category
 */

const CATEGORY_IMAGES: Record<string, string> = {
  "mens-shoes":
    "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&h=1067&q=80&fit=crop",
  "womens-shoes":
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&h=1067&q=80&fit=crop",
  "kids-shoes":
    "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&h=1067&q=80&fit=crop",
  "unisex-shoes":
    "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=800&h=1067&q=80&fit=crop",
};

function cardImage(category: CategoryWithCover): string | null {
  if (category.image) return category.image;
  const curated = CATEGORY_IMAGES[category.url_path];
  if (curated) return curated;
  return isRealImage(category.coverImage?.url) ? category.coverImage.url : null;
}

export default async function FeaturedCategories() {
  const categories = await getFeaturedCategories();
  if (categories.length === 0) return null;

  return (
    <section className="bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <ProductCarousel
          label="Shop by category"
          heading={
            <SectionHeading
              eyebrow="Collections"
              title="Shop by category"
              description="Find the perfect pair for everyone."
            />
          }
        >
          {categories.map((category, index) => (
            <CategoryCard key={category.id} category={category} preload={index < 2} />
          ))}
        </ProductCarousel>
      </div>
    </section>
  );
}

function CategoryCard({ category, preload }: { category: CategoryWithCover; preload: boolean }) {
  const imageUrl = cardImage(category);

  return (
    <Link
      href={routes.category(category.url_path)}
      className="group relative isolate block aspect-[3/4] overflow-hidden rounded-2xl bg-stone-200 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
    >
      {imageUrl && (
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 72vw"
          preload={preload}
          className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
      )}
      {/* Gradient keeps the white text readable; darkens a little on hover. */}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/15 to-transparent transition-opacity duration-300 group-hover:from-black/85" />

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
        <h3 className="text-lg font-bold text-white sm:text-2xl">{category.name}</h3>
        <p className="mt-1 text-xs text-white/70 sm:text-sm">
          {category.product_count} {category.product_count === 1 ? "style" : "styles"}
        </p>
        <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-stone-900 transition-all duration-300 group-hover:bg-accent group-hover:text-white sm:text-sm lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
          Shop now
          <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </Link>
  );
}
