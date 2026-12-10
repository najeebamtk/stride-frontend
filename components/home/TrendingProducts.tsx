import ProductCarousel from "@/components/home/ProductCarousel";
import SectionHeading from "@/components/home/SectionHeading";
import QuickAddProductCard from "@/components/product/QuickAddProductCard";
import { getTrendingProducts } from "@/lib/catalog";
import { routes } from "@/lib/format";

/**
 * "Trending now": one scrollable row of best sellers, 4 cards visible at a time
 * with ◀ ▶ arrows for the rest — the way most shoe stores show a product row.
 *
 * Picked by getTrendingProducts(): the most-ordered products of the last 30 days
 * (from real Magento orders), topped up with the biggest discounts while the
 * store has few orders.
 */
const COUNT = 8;

export default async function TrendingProducts({ skipNewest }: { skipNewest: number }) {
  const products = await getTrendingProducts(COUNT, skipNewest);
  if (products.length === 0) return null;

  return (
    <section id="trending" className="scroll-mt-24 bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <ProductCarousel
          label="Trending now"
          heading={
            <SectionHeading
              eyebrow="Best sellers this month"
              title="Trending now"
              description="Our most-ordered styles right now."
              link={{ href: routes.allProducts, label: "View all" }}
            />
          }
        >
          {products.map((product, index) => (
            <QuickAddProductCard key={product.id} product={product} preload={index < 2} />
          ))}
        </ProductCarousel>
      </div>
    </section>
  );
}
