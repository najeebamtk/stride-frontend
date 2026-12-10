"use client";

import Image from "next/image";
import { useState } from "react";
import { isRealImage } from "@/lib/format";
import { useVariantImages } from "@/components/product/VariantImageContext";
import type { MediaGalleryEntry } from "@/lib/types";

/**
 * Product image gallery — a Client Component.
 *
 * This component has STATE: which image is selected. When you click a thumbnail,
 * the big image changes. That "which image" value lives in the browser's memory
 * (useState), not in the URL, because it's not something you'd share or bookmark.
 *
 * useState is React's simplest way to remember something in the browser.
 * It's like a PHP session variable, but it lives in the browser and resets on page reload.
 *
 *   const [selected, setSelected] = useState(0);
 *         ^current    ^updater           ^initial value
 *
 * Calling setSelected(2) re-renders the component with selected === 2.
 */
export default function ProductGallery({
  images,
  productName,
}: {
  images: MediaGalleryEntry[];
  productName: string;
}) {
  // On configurable products, the colour picker can swap in the chosen colour's photos.
  const { images: variantImages } = useVariantImages();
  const source = variantImages?.length ? variantImages : images;

  // Filter out disabled images and sort by position (like Magento's gallery sort order).
  const gallery = source
    .filter((img) => !img.disabled && isRealImage(img.url))
    .sort((a, b) => a.position - b.position);

  const [selected, setSelected] = useState(0);

  // A new colour means a new set of photos: start again from the first one.
  const [shownSource, setShownSource] = useState(source);
  if (shownSource !== source) {
    setShownSource(source);
    setSelected(0);
  }

  if (gallery.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
        No image available
      </div>
    );
  }

  const mainImage = gallery[selected] ?? gallery[0];

  return (
    <div>
      {/* Main image */}
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-100">
        <Image
          src={mainImage.url}
          alt={mainImage.label || productName}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          preload
          className="object-contain p-8 mix-blend-multiply"
        />
      </div>

      {/* Thumbnails — only shown if there's more than one image */}
      {gallery.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto">
          {gallery.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setSelected(i)}
              aria-label={`View image ${i + 1}`}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100 transition ${
                i === selected
                  ? "ring-2 ring-stone-900 ring-offset-2"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              <Image
                src={img.url}
                alt={img.label || `${productName} thumbnail ${i + 1}`}
                fill
                sizes="80px"
                className="object-contain p-2 mix-blend-multiply"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
