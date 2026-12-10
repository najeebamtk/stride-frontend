"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { MediaGalleryEntry } from "@/lib/types";

/**
 * Lets the colour picker (right column) tell the gallery (left column) which
 * photos to show, e.g. the brown Oxford photo when "Brown" is picked.
 *
 * React Context is like a request-scoped registry in Magento: a parent puts a
 * value in, and any component below it can read it without passing props down.
 * Here the value is "images for the chosen colour" (null = show the product's own).
 */
type VariantImages = {
  images: MediaGalleryEntry[] | null;
  setImages: (images: MediaGalleryEntry[] | null) => void;
};

const VariantImageContext = createContext<VariantImages>({
  images: null,
  setImages: () => {},
});

export function VariantImageProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<MediaGalleryEntry[] | null>(null);
  return (
    <VariantImageContext.Provider value={{ images, setImages }}>
      {children}
    </VariantImageContext.Provider>
  );
}

export function useVariantImages() {
  return useContext(VariantImageContext);
}
