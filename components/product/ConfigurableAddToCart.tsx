"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { QuantityStepper } from "@/components/cart/AddToCartForm";
import { addToCart } from "@/lib/cart-actions";
import { openMiniCart } from "@/lib/cart-events";
import { isRealImage, routes } from "@/lib/format";
import { useVariantImages } from "@/components/product/VariantImageContext";
import { swatchColor } from "@/lib/swatches";
import type { ConfigurableOption, ConfigurableVariant } from "@/lib/types";

/**
 * Colour + size pickers and "Add to Cart" for a configurable product.
 *
 * Magento analogy: this is the storefront's swatch-renderer.js. Magento sends
 *   - configurable_options: the pickers (Color: Black/White, Size: UK 6…UK 11)
 *   - variants: every child product and which option values it stands for
 * and we work out in the browser which combinations exist and are in stock.
 *
 * The chosen values live in useState (browser memory). When the shopper adds to
 * cart we send the PARENT sku + the uids of the chosen values; Magento finds the
 * matching child product itself, just like the classic product page does.
 */

type Selection = Record<string, number | undefined>;

export default function ConfigurableAddToCart({
  sku,
  productName,
  options,
  variants,
}: {
  sku: string;
  productName: string;
  options: ConfigurableOption[];
  variants: ConfigurableVariant[];
}) {
  const sortedOptions = useMemo(
    () => [...options].sort((a, b) => a.position - b.position),
    [options],
  );

  // Only children that can actually be bought.
  const buyable = useMemo(
    () => variants.filter((v) => v.product.stock_status === "IN_STOCK"),
    [variants],
  );

  /** Does an in-stock child exist that matches every value in `selection`? */
  const isAvailable = (selection: Selection) =>
    buyable.some((v) =>
      Object.entries(selection).every(
        ([code, value]) =>
          value === undefined ||
          v.attributes.some((a) => a.code === code && a.value_index === value),
      ),
    );

  // Nothing is pre-selected: the gallery starts on the product's own photo, and
  // picking a colour swaps in that colour's photo (see VariantImageContext).
  const [selection, setSelection] = useState<Selection>({});
  const { setImages } = useVariantImages();

  /** Photos of the first child in this colour that has any (all sizes share them). */
  function imagesForColor(colorValue: number) {
    const match = variants.find(
      (v) =>
        v.attributes.some((a) => a.code === "color" && a.value_index === colorValue) &&
        v.product.media_gallery?.some((img) => !img.disabled && isRealImage(img.url)),
    );
    return match?.product.media_gallery ?? null;
  }

  // Leaving the page (or switching product) puts the gallery back to normal.
  useEffect(() => () => setImages(null), [setImages]);

  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [showMissing, setShowMissing] = useState(false);
  const [result, setResult] = useState<{ type: "added" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (result?.type !== "added") return;
    const timer = setTimeout(() => setResult(null), 5000);
    return () => clearTimeout(timer);
  }, [result]);

  const missing = sortedOptions.filter((o) => selection[o.attribute_code] === undefined);

  function choose(code: string, value: number) {
    setResult(null);
    setShowMissing(false);
    if (code === "color") setImages(imagesForColor(value));
    setSelection((current) => {
      const next = { ...current, [code]: value };
      // If the new colour doesn't come in the chosen size, clear the size (and vice versa).
      for (const other of sortedOptions) {
        if (other.attribute_code === code || next[other.attribute_code] === undefined) continue;
        if (!isAvailable(next)) next[other.attribute_code] = undefined;
      }
      return next;
    });
  }

  function handleAdd() {
    if (missing.length) {
      setShowMissing(true);
      return;
    }
    const uids = sortedOptions.map(
      (o) => o.values.find((v) => v.value_index === selection[o.attribute_code])!.uid,
    );
    const chosen = sortedOptions
      .map((o) => o.values.find((v) => v.value_index === selection[o.attribute_code])!.label)
      .join(", ");

    setResult(null);
    startTransition(async () => {
      const res = await addToCart(sku, quantity, uids);
      if (res.ok) openMiniCart();
      setResult(
        res.ok
          ? { type: "added", message: `${productName} (${chosen}) added to your bag.` }
          : { type: "error", message: res.message },
      );
    });
  }

  if (buyable.length === 0) {
    return (
      <button disabled className="w-full cursor-not-allowed rounded-full bg-stone-200 px-8 py-4 text-base font-semibold text-stone-500 sm:w-auto">
        Out of Stock
      </button>
    );
  }

  return (
    <div className="space-y-6">
      {sortedOptions.map((option) => {
        const selectedValue = option.values.find((v) => v.value_index === selection[option.attribute_code]);
        const isColor = option.attribute_code === "color";
        const highlight = showMissing && !selectedValue;

        return (
          <fieldset key={option.attribute_code}>
            <legend className="flex w-full items-baseline justify-between text-sm">
              <span>
                <span className="font-semibold text-stone-900">{option.label}:</span>{" "}
                <span className="text-stone-600">{selectedValue?.label ?? (isColor ? "Choose a colour" : "Choose a size")}</span>
              </span>
              {!isColor && <span className="text-xs text-stone-500">UK sizing</span>}
            </legend>

            <div
              className={`mt-3 flex flex-wrap gap-2 rounded-xl transition ${
                highlight ? "ring-2 ring-red-500 ring-offset-4" : ""
              }`}
            >
              {option.values.map((value) => {
                const active = value.value_index === selection[option.attribute_code];
                const available = isAvailable({ ...selection, [option.attribute_code]: value.value_index });

                return isColor ? (
                  <ColorSwatch
                    key={value.uid}
                    label={value.label}
                    active={active}
                    available={available}
                    onClick={() => choose(option.attribute_code, value.value_index)}
                  />
                ) : (
                  <button
                    key={value.uid}
                    type="button"
                    onClick={() => choose(option.attribute_code, value.value_index)}
                    disabled={!available}
                    aria-pressed={active}
                    aria-label={available ? value.label : `${value.label} (sold out)`}
                    className={`h-11 min-w-16 rounded-lg border px-3 text-sm font-medium tabular-nums transition ${
                      active
                        ? "border-stone-900 bg-stone-900 text-white"
                        : available
                          ? "border-stone-300 bg-white text-stone-900 hover:border-stone-900"
                          : "cursor-not-allowed border-stone-200 bg-stone-50 text-stone-300 line-through"
                    }`}
                  >
                    {value.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <QuantityStepper value={quantity} onChange={setQuantity} disabled={pending} />
          <button
            type="button"
            onClick={handleAdd}
            disabled={pending}
            className="flex-1 rounded-full bg-stone-900 px-8 py-4 text-base font-semibold text-white transition hover:bg-stone-700 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:flex-none"
          >
            {pending ? "Adding…" : "Add to Cart"}
          </button>
        </div>

        <div aria-live="polite" className="mt-3 min-h-6 text-sm">
          {showMissing && missing.length > 0 && (
            <p className="text-red-600">
              Please choose a {missing.map((o) => o.label.toLowerCase()).join(" and ")}.
            </p>
          )}
          {result?.type === "added" && (
            <p className="text-emerald-700">
              {result.message}{" "}
              <Link href={routes.cart} className="font-semibold underline underline-offset-2">
                View bag →
              </Link>
            </p>
          )}
          {result?.type === "error" && <p className="text-red-600">{result.message}</p>}
        </div>
      </div>
    </div>
  );
}

function ColorSwatch({
  label,
  active,
  available,
  onClick,
}: {
  label: string;
  active: boolean;
  available: boolean;
  onClick: () => void;
}) {

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!available}
      aria-pressed={active}
      aria-label={available ? label : `${label} (sold out)`}
      title={label}
      className={`relative flex h-11 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-sm font-medium transition ${
        active
          ? "border-stone-900 ring-1 ring-stone-900"
          : available
            ? "border-stone-300 hover:border-stone-900"
            : "cursor-not-allowed border-stone-200 text-stone-300"
      }`}
    >
      <span
        aria-hidden
        className={`h-8 w-8 rounded-full border border-stone-300 ${available ? "" : "opacity-40"}`}
        style={{ backgroundColor: swatchColor(label) }}
      />
      <span className={available ? "text-stone-900" : "line-through"}>{label}</span>
    </button>
  );
}
