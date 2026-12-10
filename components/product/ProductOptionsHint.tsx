import { swatchColor } from "@/lib/swatches";
import type { ProductSummary } from "@/lib/types";

const MAX_DOTS = 5;

/**
 * Small "this comes in options" line for product cards, e.g.
 *   ● ● ● ●  4 colours · 6 sizes
 * Renders nothing for simple products, so cards for them look as before.
 * Plain Server Component: no JavaScript is sent to the browser.
 */
export default function ProductOptionsHint({ product }: { product: ProductSummary }) {
  const options = product.configurable_options;
  if (product.__typename !== "ConfigurableProduct" || !options?.length) return null;

  const colors = options.find((o) => o.attribute_code === "color")?.values ?? [];
  const others = options.filter((o) => o.attribute_code !== "color");

  const parts = [
    colors.length ? `${colors.length} ${colors.length === 1 ? "colour" : "colours"}` : null,
    ...others.map((o) => {
      const word = o.label.toLowerCase();
      return `${o.values.length} ${o.values.length === 1 ? word : `${word}s`}`;
    }),
  ].filter(Boolean);

  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-stone-500">
      {colors.length > 0 && (
        <span className="flex items-center -space-x-1" aria-hidden>
          {colors.slice(0, MAX_DOTS).map((c) => (
            <span
              key={c.value_index}
              title={c.label}
              className="h-3.5 w-3.5 rounded-full border border-white ring-1 ring-stone-300"
              style={{ backgroundColor: swatchColor(c.label) }}
            />
          ))}
          {colors.length > MAX_DOTS && (
            <span className="pl-2 text-[11px] text-stone-500">+{colors.length - MAX_DOTS}</span>
          )}
        </span>
      )}
      <span>{parts.join(" · ")}</span>
    </div>
  );
}
