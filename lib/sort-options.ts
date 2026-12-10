/** Sort options the visitor can pick. The key is what Magento's `sort` argument expects. */
export const SORT_OPTIONS = [
  { key: "position-ASC", label: "Featured", field: "position", dir: "ASC" },
  { key: "name-ASC", label: "Name A–Z", field: "name", dir: "ASC" },
  { key: "price-ASC", label: "Price: Low → High", field: "price", dir: "ASC" },
  { key: "price-DESC", label: "Price: High → Low", field: "price", dir: "DESC" },
] as const;

/**
 * Search results default to "Best match", like Magento's catalogsearch/result page
 * ("Relevance"). Category position means nothing for a search, so it's left out.
 */
export const SEARCH_SORT_OPTIONS = [
  { key: "relevance-DESC", label: "Best match", field: "relevance", dir: "DESC" },
  ...SORT_OPTIONS.filter((o) => o.key !== "position-ASC"),
] as const;

export type SortOption = { key: string; label: string; field: string; dir: string };

export type SortKey = (typeof SORT_OPTIONS)[number]["key"];
