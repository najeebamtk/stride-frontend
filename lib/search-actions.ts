"use server";

import { getSearchSuggestions } from "./catalog";
import type { ProductSummary } from "./types";

/**
 * Called by the header search box while the shopper types (Magento's
 * "search autocomplete" / quick search dropdown). Runs on the server, so the
 * browser never talks to Magento directly.
 */
export async function fetchSearchSuggestions(
  term: string,
): Promise<{ items: ProductSummary[]; total: number }> {
  const q = term.trim();
  // Magento's own minimum query length is 3 characters by default.
  if (q.length < 2) return { items: [], total: 0 };
  try {
    const { items, total_count } = await getSearchSuggestions(q, 5);
    return { items, total: total_count };
  } catch (error) {
    console.warn("[search] suggestions failed:", error instanceof Error ? error.message : error);
    return { items: [], total: 0 };
  }
}
