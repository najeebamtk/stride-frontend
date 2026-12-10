import ProductCard from "@/components/product/ProductCard";
import type { ProductSummary } from "@/lib/types";

/** A row of up to 4 related products below the main product info. */
export default function RelatedProducts({
  products,
}: {
  products: ProductSummary[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="mt-20 border-t border-stone-200 pt-12">
      <h2 className="text-2xl font-bold tracking-tight text-stone-900">
        You might also like
      </h2>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
