import ProductCarousel from "@/components/home/ProductCarousel";
import SectionHeading from "@/components/home/SectionHeading";
import QuickAddProductCard from "@/components/product/QuickAddProductCard";
import { getNewArrivals } from "@/lib/catalog";
import { routes } from "@/lib/format";

/**
 * Horizontally scrollable row of the newest products in Magento, each tagged "New", with "Quick add".
 * Full width like the hero: no max-width box, just the usual side padding.
 */
export default async function NewArrivals({ count }: { count: number }) {
  const products = await getNewArrivals(count);
  if (products.length === 0) return null;

  return (
    <section id="new-arrivals" className="w-full scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <ProductCarousel
        label="New arrivals"
        heading={
          <SectionHeading
            eyebrow="Just landed"
            title="New arrivals"
            description="The latest styles to hit the store."
            link={{ href: routes.allProducts, label: "View all" }}
          />
        }
      >
        {products.map((product) => (
          <QuickAddProductCard key={product.id} product={product} badge="New" square />
        ))}
      </ProductCarousel>
    </section>
  );
}
