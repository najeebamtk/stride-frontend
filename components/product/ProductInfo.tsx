import type { ReactNode } from "react";
import AddToCartForm from "@/components/cart/AddToCartForm";
import ConfigurableAddToCart from "@/components/product/ConfigurableAddToCart";
import { formatPrice } from "@/lib/format";
import type { ProductDetail } from "@/lib/types";

/**
 * Product name, price, SKU, stock, description and add-to-cart button.
 * This is a Server Component; only the AddToCartForm inside it is a
 * Client Component (it ships a little JavaScript for the button).
 */
export default function ProductInfo({
  product,
  wishlistButton,
  stockNote,
}: {
  /** "Only 3 left" badge (streams in separately, since stock changes often). */
  stockNote?: ReactNode;
  product: ProductDetail;
  /** Heart button, rendered next to Add to Cart (passed in by the page). */
  wishlistButton?: ReactNode;
}) {
  const { regular_price, final_price, discount } =
    product.price_range.minimum_price;
  const onSale = (discount?.percent_off ?? 0) > 0;
  const inStock = product.stock_status === "IN_STOCK";

  return (
    <div>
      {/* Price */}
      <div className="flex items-baseline gap-3">
        <span
          className={`text-3xl font-bold ${onSale ? "text-red-600" : "text-stone-900"}`}
        >
          {formatPrice(final_price)}
        </span>
        {onSale && (
          <>
            <span className="text-lg text-stone-400 line-through">
              {formatPrice(regular_price)}
            </span>
            <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
              Save {Math.round(discount!.percent_off)}%
            </span>
          </>
        )}
      </div>

      {/* SKU and stock */}
      <div className="mt-4 flex items-center gap-4 text-sm">
        <span className="text-stone-500">SKU: {product.sku}</span>
        <span
          className={`font-medium ${inStock ? "text-green-700" : "text-red-600"}`}
        >
          {inStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      {inStock && stockNote}

      {/* Short description */}
      {product.short_description?.html && (
        <div
          className="mt-6 text-stone-600 [&_p]:mt-2"
          dangerouslySetInnerHTML={{ __html: product.short_description.html }}
        />
      )}

      {/* Add to Cart */}
      <div className="mt-8 flex items-start gap-3">
        <div className="min-w-0 flex-1">
        {product.__typename === "ConfigurableProduct" ? (
          inStock && product.configurable_options?.length ? (
            // Colour + size pickers (client component); Add to Cart sends the chosen options.
            <ConfigurableAddToCart
              sku={product.sku}
              productName={product.name}
              options={product.configurable_options}
              variants={product.variants ?? []}
            />
          ) : (
            <AddToCartForm sku={product.sku} productName={product.name} inStock={false} />
          )
        ) : (
          <AddToCartForm sku={product.sku} productName={product.name} inStock={inStock} />
        )}
        </div>
        {wishlistButton}
      </div>

      {/* Full description */}
      {product.description?.html && (
        <div className="mt-12 border-t border-stone-200 pt-8">
          <h2 className="text-lg font-semibold text-stone-900">Description</h2>
          <div
            className="mt-4 max-w-none text-stone-600 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-stone-900 [&_h3]:mt-4 [&_h3]:font-medium [&_h3]:text-stone-900 [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: product.description.html }}
          />
        </div>
      )}
    </div>
  );
}
