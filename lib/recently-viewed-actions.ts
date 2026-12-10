"use server";

import { getProductsBySkus } from "./catalog";
import type { ProductSummary } from "./types";

/** Fresh product data for the SKUs in the browser's "recently viewed" list. */
export async function fetchRecentlyViewed(skus: string[]): Promise<ProductSummary[]> {
  // Only accept a short list of plain strings: this is callable from the browser.
  const clean = skus.filter((s) => typeof s === "string" && s.length > 0 && s.length <= 64).slice(0, 12);
  if (clean.length === 0) return [];
  try {
    return await getProductsBySkus(clean);
  } catch (error) {
    console.warn("[recently viewed] lookup failed:", error instanceof Error ? error.message : error);
    return [];
  }
}
