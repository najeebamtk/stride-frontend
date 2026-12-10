import { Suspense } from "react";
import HeroBanner from "@/components/home/HeroBanner";
import TrustBadges from "@/components/home/TrustBadges";
import FeaturedCategories from "@/components/home/FeaturedCategories";
import NewArrivals from "@/components/home/NewArrivals";
import PromoBanners from "@/components/home/PromoBanners";
import TrendingProducts from "@/components/home/TrendingProducts";
import OfferBanner from "@/components/home/OfferBanner";
import Newsletter from "@/components/home/Newsletter";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import Reveal from "@/components/home/Reveal";
import {
  CarouselSkeleton,
  CategoryCardsSkeleton,
  OfferBannerSkeleton,
} from "@/components/home/HomeSkeletons";

/** How many products the New Arrivals row shows (Trending skips these to avoid repeats). */
const NEW_ARRIVALS_COUNT = 12;

/**
 * The homepage.
 *
 * Every section that reads Magento fetches its own data and sits in its own
 * <Suspense> boundary — like Magento blocks that each load independently.
 * If one section is slow, the others still appear, with a skeleton in its place.
 *
 * The order follows a normal shoe store: grab attention, answer "can I trust you?",
 * then browse by category, see what's new, and finish with the best sellers.
 * Light and white bands alternate so two product rows never run together.
 *
 *   1. Hero slider          (dark)
 *   2. Shipping / returns    (thin strip)
 *   3. Shop by category     (Magento categories, light band)
 *   4. New arrivals         (Magento products tagged "New", scrollable row)
 *   5. Promo tiles          (two marketing banners)
 *   6. Trending now         (Magento best sellers, scrollable row, light band)
 *   7. Special offer banner (biggest Magento discount + countdown; hidden with no sale)
 *   8. Recently viewed      (this browser's history, hidden if empty)
 *   9. Newsletter           (posts to Magento, dark)
 *
 * Sections below the hero are wrapped in <Reveal>: they fade up as they scroll
 * into view, and their cards arrive one after another.
 */
export default function HomePage() {
  return (
    <>
      <HeroBanner />
      <TrustBadges />

      <Reveal>
        <Suspense fallback={<CategoryCardsSkeleton />}>
          <FeaturedCategories />
        </Suspense>
      </Reveal>

      <Reveal>
        <Suspense fallback={<CarouselSkeleton fullWidth />}>
          <NewArrivals count={NEW_ARRIVALS_COUNT} />
        </Suspense>
      </Reveal>

      <Reveal>
        <PromoBanners />
      </Reveal>

      <Reveal>
        <Suspense fallback={<CarouselSkeleton band />}>
          <TrendingProducts skipNewest={NEW_ARRIVALS_COUNT} />
        </Suspense>
      </Reveal>

      <Reveal>
        <Suspense fallback={<OfferBannerSkeleton />}>
          <OfferBanner />
        </Suspense>
      </Reveal>

      {/* Shows only for shoppers who have viewed products before */}
      <RecentlyViewed className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20" />

      <Reveal>
        <Newsletter />
      </Reveal>
    </>
  );
}
