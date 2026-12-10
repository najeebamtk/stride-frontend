import "server-only";
import { SEARCH_SORT_OPTIONS, SORT_OPTIONS, type SortOption } from "./sort-options";
import { cacheLife, cacheTag } from "next/cache";
import { magentoQuery } from "./magento";
import type {
  Category,
  CategoryDetail,
  CategoryProducts,
  CategoryWithCover,
  ProductDetail,
  ProductSummary,
} from "./types";

const ROOT_CATEGORY_ID = process.env.MAGENTO_ROOT_CATEGORY_ID ?? "17";

/* ------------------------------------------------------------------ */
/* GraphQL fragments                                                   */
/* ------------------------------------------------------------------ */

const CATEGORY_FIELDS = `
  id
  name
  url_key
  url_path
  position
  product_count
  include_in_menu
`;

export const PRODUCT_SUMMARY_FIELDS = `
  __typename
  id
  name
  sku
  url_key
  small_image { url label }
  rating_summary
  review_count
  price_range {
    minimum_price {
      regular_price { value currency }
      final_price { value currency }
      discount { percent_off }
    }
  }
  ... on ConfigurableProduct {
    configurable_options {
      attribute_code
      label
      values { value_index label }
    }
  }
`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function sortByPosition(categories: Category[]): Category[] {
  return [...categories]
    .filter((c) => c.include_in_menu !== 0)
    .sort((a, b) => a.position - b.position)
    .map((c) => ({ ...c, children: sortByPosition(c.children ?? []) }));
}

type CategoryNode = { id: number; children?: CategoryNode[] };

/** All category IDs in a branch: the category itself plus every child. */
export function collectCategoryIds(category: CategoryNode): string[] {
  return [String(category.id), ...(category.children ?? []).flatMap(collectCategoryIds)];
}

/* ------------------------------------------------------------------ */
/* Data functions                                                      */
/* ------------------------------------------------------------------ */

/**
 * The Footwear category tree: Men's / Women's / Kids' / Unisex and their subcategories.
 *
 * "use cache" is Next's version of Magento's block cache: the result is stored and
 * reused for every visitor until it expires (cacheLife) or is cleared by tag (cacheTag).
 */
export async function getCategoryTree(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  const data = await magentoQuery<{ categories: { items: Category[] } }>(
    `query CategoryTree($id: String!) {
      categories(filters: { ids: { eq: $id } }) {
        items {
          ${CATEGORY_FIELDS}
          children {
            ${CATEGORY_FIELDS}
            children { ${CATEGORY_FIELDS} }
          }
        }
      }
    }`,
    { id: ROOT_CATEGORY_ID },
  );

  const root = data.categories.items[0];
  if (!root) {
    throw new Error(`Category ${ROOT_CATEGORY_ID} was not found in Magento`);
  }
  return sortByPosition(root.children ?? []);
}

/**
 * Every product in the Footwear tree (77 today), fetched in one cached request.
 * The homepage sections below all slice this same list, so the homepage costs
 * Magento a single products query per cache period.
 */
async function getAllProducts(): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const tree = await getCategoryTree();
  const ids = tree.flatMap(collectCategoryIds);

  const data = await magentoQuery<{ products: { items: ProductSummary[] } }>(
    `query AllProducts($ids: [String]) {
      products(filter: { category_id: { in: $ids } }, pageSize: 200) {
        items { ${PRODUCT_SUMMARY_FIELDS} }
      }
    }`,
    { ids },
  );

  return data.products.items;
}

/**
 * Every product in the Footwear catalogue, newest first — the "Shop all" page.
 * Small catalogue, so one cached request is enough; add paging if it grows.
 */
export async function getAllShoes(): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const all = await getAllProducts();
  return [...all].sort((a, b) => b.id - a.id);
}

const percentOff = (p: ProductSummary) =>
  p.price_range.minimum_price.discount?.percent_off ?? 0;

/**
 * Newest products across the whole Footwear tree.
 *
 * Magento's GraphQL can't sort by creation date out of the box, so we sort the
 * cached catalog by entity ID: a higher ID means the product was created later.
 */
export async function getNewArrivals(limit = 8): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const all = await getAllProducts();
  return [...all].sort((a, b) => b.id - a.id).slice(0, limit);
}

/** How far back "Trending now" looks when counting orders. */
const TRENDING_DAYS = 30;

/**
 * SKUs of the most-ordered products in the last `days` days, best first.
 * Comes from our Magento module Codilar_BestSellersGraphQl, which counts real
 * order lines (cancelled and refunded orders don't count; all sizes of a shoe
 * add up to the one product).
 * Returns [] if the module isn't installed or Magento errors, so the homepage
 * still works.
 */
async function getBestSellingSkus(days: number, pageSize: number): Promise<string[]> {
  try {
    const data = await magentoQuery<{ bestSellingProducts: { sku: string }[] }>(
      `query BestSellers($days: Int, $pageSize: Int) {
        bestSellingProducts(days: $days, pageSize: $pageSize) { sku }
      }`,
      { days, pageSize },
    );
    return data.bestSellingProducts.map((p) => p.sku);
  } catch (error) {
    console.warn("[trending] best sellers unavailable, using discounts instead:", error instanceof Error ? error.message : error);
    return [];
  }
}

/**
 * "Trending now" products for the homepage: the most-ordered products of the
 * last 30 days.
 *
 * - Only products from the Footwear catalog are shown (order history may include
 *   products that are now disabled or outside the shoe categories).
 * - If fewer than `limit` products have been ordered (a new store), the rest of the
 *   slots are filled with the biggest discounts, skipping the `skipNewest` newest
 *   products that New Arrivals already shows.
 * - Cached for an hour, so a new order shows up here within the hour.
 */
export async function getTrendingProducts(limit = 8, skipNewest = 0): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "bestsellers");

  // Ask for extra SKUs in case some aren't in the shoe catalog any more.
  const [all, bestSkus] = await Promise.all([getAllProducts(), getBestSellingSkus(TRENDING_DAYS, limit * 3)]);

  const bySku = new Map(all.map((p) => [p.sku, p]));
  const picked = bestSkus
    .map((sku) => bySku.get(sku))
    .filter((p): p is ProductSummary => p !== undefined)
    .slice(0, limit);

  if (picked.length >= limit) return picked;

  // Not enough orders yet: top up with the biggest discounts.
  const newest = new Set(
    [...all].sort((a, b) => b.id - a.id).slice(0, skipNewest).map((p) => p.id),
  );
  const pickedIds = new Set(picked.map((p) => p.id));
  const fillers = all
    .filter((p) => !pickedIds.has(p.id) && !newest.has(p.id))
    // Array.sort is stable, so products with equal discounts keep Magento's order.
    .sort((a, b) => percentOff(b) - percentOff(a));

  return [...picked, ...fillers].slice(0, limit);
}

/** The best sale running right now, for the homepage offer banner. */
export type CurrentDeal = {
  /** Largest discount in the catalog, as a whole percentage. */
  percentOff: number;
  /**
   * Last day the best deal runs ("2026-12-15"), from the products' "Special Price To"
   * date in Magento admin. null when any of them has no end date (an open-ended sale),
   * so we never show a countdown that isn't real.
   */
  endsOn: string | null;
};

/**
 * The current deal, or null when nothing in the catalog is discounted
 * (the homepage then hides the offer banner instead of advertising a sale that doesn't exist).
 */
export async function getCurrentDeal(): Promise<CurrentDeal | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const all = await getAllProducts();
  const best = Math.floor(Math.max(0, ...all.map(percentOff)));
  if (best <= 0) return null;

  // End dates of the products giving that best discount ("Up to X% off" lasts until the last one ends).
  const topSkus = all.filter((p) => Math.floor(percentOff(p)) === best).map((p) => p.sku);
  const data = await magentoQuery<{ products: { items: { special_to_date: string | null }[] } }>(
    `query DealEndDates($skus: [String], $pageSize: Int!) {
      products(filter: { sku: { in: $skus } }, pageSize: $pageSize) {
        items { special_to_date }
      }
    }`,
    { skus: topSkus, pageSize: topSkus.length },
  );

  // Magento sends "2026-12-15 00:00:00"; the price applies through that whole day.
  const dates = data.products.items.map((item) => item.special_to_date?.slice(0, 10) ?? null);
  const endsOn = dates.length > 0 && dates.every(Boolean) ? (dates as string[]).sort().at(-1)! : null;

  return { percentOff: best, endsOn };
}

/**
 * The top-level categories, each with one product photo to use as a cover image.
 * All four lookups go to Magento in a single request using GraphQL aliases (c0, c1...).
 */
export async function getFeaturedCategories(): Promise<CategoryWithCover[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories", "products");

  const tree = await getCategoryTree();
  if (tree.length === 0) return [];

  // One request: each category's own image (admin → Catalog → Categories → Content →
  // Category Image), plus one product photo per category as a fallback cover.
  const variableDefs = ["$catIds: [String]", ...tree.map((_, i) => `$c${i}: [String]`)].join(", ");
  const selections = tree
    .map(
      (_, i) => `c${i}: products(
        filter: { category_id: { in: $c${i} } }
        pageSize: 1
        sort: { position: ASC }
      ) { items { small_image { url label } } }`,
    )
    .join("\n");

  const variables = {
    catIds: tree.map((category) => String(category.id)),
    ...Object.fromEntries(tree.map((category, i) => [`c${i}`, collectCategoryIds(category)])),
  };

  const data = await magentoQuery<
    { cats: { items: { id: number; image: string | null }[] } } & Record<
      string,
      { items: Pick<ProductSummary, "small_image">[] }
    >
  >(
    `query CategoryCovers(${variableDefs}) {
      cats: categories(filters: { ids: { in: $catIds } }) { items { id image } }
      ${selections}
    }`,
    variables,
  );

  const imageById = new Map(data.cats.items.map((c) => [c.id, absoluteMagentoUrl(c.image)]));

  return tree.map((category, i) => ({
    ...category,
    image: imageById.get(category.id) ?? null,
    coverImage: data[`c${i}`]?.items[0]?.small_image ?? null,
  }));
}

/**
 * Magento returns category images as a path ("/media/catalog/category/old.jpg")
 * on some versions and as a full URL on others. Always give back a full URL.
 */
function absoluteMagentoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const origin = new URL(process.env.MAGENTO_GRAPHQL_URL ?? "http://localhost/graphql").origin;
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

/* ------------------------------------------------------------------ */
/* Mega menu: products per subcategory                                 */
/* ------------------------------------------------------------------ */

export type MegaMenuCategory = Category & {
  products: ProductSummary[];
};

export type MegaMenuParent = Omit<Category, "children"> & {
  children: MegaMenuCategory[];
};

/**
 * Fetch products for every subcategory to power the mega menu.
 *
 * Uses GraphQL aliases to get everything in ONE request — the same technique
 * as getFeaturedCategories(). Each alias fetches up to 5 products for one
 * subcategory. The whole result is cached for hours, so the header stays fast.
 *
 * Think of it like Magento's block cache for the top navigation:
 * the data is expensive the first time, but then it's instant for every visitor.
 */
export async function getMegaMenuData(): Promise<MegaMenuParent[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories", "products");

  const tree = await getCategoryTree();

  // Collect every subcategory (leaf) across all parents
  const allSubs: { parent: Category; sub: Category; alias: string }[] = [];
  for (const parent of tree) {
    for (const sub of parent.children) {
      const alias = `s${allSubs.length}`;
      allSubs.push({ parent, sub, alias });
    }
  }

  if (allSubs.length === 0) return tree.map((p) => ({ ...p, children: [] }));

  // Build one batched query: s0, s1, s2… each fetching 5 products
  const variableDefs = allSubs.map((s) => `$${s.alias}: [String]`).join(", ");
  const selections = allSubs
    .map(
      (s) => `${s.alias}: products(
        filter: { category_id: { in: $${s.alias} } }
        pageSize: 5
        sort: { position: ASC }
      ) { items { ${PRODUCT_SUMMARY_FIELDS} } }`,
    )
    .join("\n");

  const variables = Object.fromEntries(
    allSubs.map((s) => [s.alias, collectCategoryIds(s.sub)]),
  );

  const data = await magentoQuery<
    Record<string, { items: ProductSummary[] }>
  >(`query MegaMenu(${variableDefs}) { ${selections} }`, variables);

  // Reassemble: attach products to their subcategory
  const subMap = new Map<number, ProductSummary[]>();
  for (const s of allSubs) {
    subMap.set(s.sub.id, data[s.alias]?.items ?? []);
  }

  return tree.map((parent) => ({
    ...parent,
    children: parent.children.map((sub) => ({
      ...sub,
      products: subMap.get(sub.id) ?? [],
    })),
  }));
}

/* ------------------------------------------------------------------ */
/* Category page                                                       */
/* ------------------------------------------------------------------ */

const CATEGORY_DETAIL_FIELDS = `
  ${CATEGORY_FIELDS}
  meta_title
  meta_description
  description
  image
  breadcrumbs { category_id category_name category_url_path }
  children { ${CATEGORY_FIELDS} }
`;

/**
 * Look up a single category by its url_path ("mens-shoes/sneakers").
 * Returns null if no category with that path exists in Magento.
 */
export async function getCategoryByPath(urlPath: string): Promise<CategoryDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  const data = await magentoQuery<{ categories: { items: CategoryDetail[] } }>(
    `query CategoryByPath($path: String!) {
      categories(filters: { url_path: { eq: $path } }) {
        items { ${CATEGORY_DETAIL_FIELDS} }
      }
    }`,
    { path: urlPath },
  );

  return data.categories.items[0] ?? null;
}



const PAGE_SIZE = 12;

/**
 * Products in a category with filters, sorting and pagination.
 *
 * NOT cached with "use cache", because every combination of filters + sort + page
 * is different, and there are hundreds of combinations. Instead, it's fresh on every
 * visit (like a Magento listing page with layered navigation).
 * We wrap the component that calls this in <Suspense> so the page shell still loads fast.
 */
export async function getCategoryProducts(
  categoryIds: string[],
  options: ListingOptions = {},
): Promise<CategoryProducts> {
  return listProducts({ categoryIds }, options, SORT_OPTIONS);
}

/**
 * Search results: what Magento's catalogsearch/result page shows for ?q=…
 * Same filters / sort / paging as a category, but driven by the search term
 * (Magento sends it to OpenSearch/Elasticsearch, so it matches name, SKU,
 * description… whatever attributes are "Use in Search" in the admin).
 */
export async function searchProducts(
  term: string,
  options: ListingOptions = {},
): Promise<CategoryProducts> {
  return listProducts({ search: term }, { sort: "relevance-DESC", ...options }, SEARCH_SORT_OPTIONS);
}

/**
 * Live suggestions for the header search box: a handful of matching products,
 * no filters or aggregations (keeps it fast while the shopper types).
 */
export async function getSearchSuggestions(
  term: string,
  limit = 5,
): Promise<{ items: ProductSummary[]; total_count: number }> {
  const data = await magentoQuery<{ products: { items: ProductSummary[]; total_count: number } }>(
    `query SearchSuggestions($search: String!, $pageSize: Int!) {
      products(search: $search, pageSize: $pageSize, sort: { relevance: DESC }) {
        items { ${PRODUCT_SUMMARY_FIELDS} }
        total_count
      }
    }`,
    { search: term, pageSize: limit },
  );
  return data.products;
}

type ListingOptions = {
  page?: number;
  sort?: string;
  filters?: Record<string, string>;
};

/** Shared by category pages and search: one products(...) query with layered navigation. */
async function listProducts(
  source: { categoryIds?: string[]; search?: string },
  {
    page = 1,
    sort,
    filters = {} as Record<string, string>,
  }: ListingOptions,
  sortOptions: readonly SortOption[],
): Promise<CategoryProducts> {
  const sortOption =
    sortOptions.find((o) => o.key === sort) ?? sortOptions[0];

  // Build filter: by category (category page) and/or search term (search page),
  // then add any visitor-chosen attributes.
  const filterParts: string[] = [];
  const variableDefs: string[] = [];
  const variables: Record<string, unknown> = {};
  if (source.categoryIds) {
    filterParts.push(`category_id: { in: $categoryIds }`);
    variableDefs.push(`$categoryIds: [String]`);
    variables.categoryIds = source.categoryIds;
  }
  if (source.search !== undefined) {
    variableDefs.push(`$search: String`);
    variables.search = source.search;
  }

  // Attributes to skip: we already filter by category above, and Magento returns
  // category aggregations under different names depending on the version.
  const skipAttrs = new Set(["category_id", "category_uid"]);

  for (const [attr, val] of Object.entries(filters)) {
    if (!val || skipAttrs.has(attr)) continue;
    // Price ranges come as "10_20", attributes as single values.
    if (attr === "price") {
      const [from, to] = val.split("_");
      filterParts.push(`price: { from: "${from}", to: "${to}" }`);
    } else {
      const varName = `f_${attr}`;
      variableDefs.push(`$${varName}: [String]`);
      variables[varName] = val.split(",");
      filterParts.push(`${attr}: { in: $${varName} }`);
    }
  }

  // Inline the sort directly in the query instead of using a variable.
  // Some Magento versions don't handle ProductAttributeSortInput as a variable well.
  const sortInline = `{ ${sortOption.field}: ${sortOption.dir} }`;

  const data = await magentoQuery<{ products: CategoryProducts }>(
    `query ProductListing(
       ${[...variableDefs, "$pageSize: Int!", "$currentPage: Int!"].join(", ")}
     ) {
      products(
        ${source.search !== undefined ? "search: $search" : ""}
        ${filterParts.length ? `filter: { ${filterParts.join(", ")} }` : ""}
        sort: ${sortInline}
        pageSize: $pageSize
        currentPage: $currentPage
      ) {
        items { ${PRODUCT_SUMMARY_FIELDS} }
        total_count
        page_info { current_page page_size total_pages }
        aggregations {
          attribute_code
          label
          options { label value count }
        }
      }
    }`,
    {
      ...variables,
      pageSize: PAGE_SIZE,
      currentPage: page,
    },
  );

  // Strip out category aggregations — the visitor navigates categories via the
  // subcategory chips and the menu, not via the filter sidebar.
  // Magento 2.4.5 returns "category_id", newer versions return "category_uid".
  const hiddenAggs = new Set(["category_id", "category_uid"]);
  data.products.aggregations = data.products.aggregations.filter(
    (a) => !hiddenAggs.has(a.attribute_code),
  );

  return data.products;
}

/* ------------------------------------------------------------------ */
/* Product detail page                                                 */
/* ------------------------------------------------------------------ */

const PRODUCT_DETAIL_FIELDS = `
  ${PRODUCT_SUMMARY_FIELDS}
  meta_title
  meta_description
  short_description { html }
  description { html }
  stock_status
  media_gallery { url label position disabled }
  categories { name url_path breadcrumbs { category_id category_name category_url_path } }
  related_products { ${PRODUCT_SUMMARY_FIELDS} }
  ... on ConfigurableProduct {
    configurable_options {
      attribute_code
      label
      position
      values { uid value_index label }
    }
    variants {
      attributes { code value_index }
      product {
        sku
        stock_status
        media_gallery { url label position disabled }
        price_range {
          minimum_price {
            regular_price { value currency }
            final_price { value currency }
          }
        }
      }
    }
  }
`;

/**
 * Fetch a single product by its url_key (the SEO-friendly slug).
 * Returns null if no product exists with that key.
 *
 * Cached for an hour — a price change in the admin shows up after that,
 * or instantly if you add cache invalidation later (revalidateTag("products")).
 */
export async function getProductByUrlKey(urlKey: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const data = await magentoQuery<{ products: { items: ProductDetail[] } }>(
    `query ProductDetail($urlKey: String!) {
      products(filter: { url_key: { eq: $urlKey } }) {
        items { ${PRODUCT_DETAIL_FIELDS} }
      }
    }`,
    { urlKey },
  );

  return data.products.items[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* Lookups by SKU (recently viewed) and stock urgency                  */
/* ------------------------------------------------------------------ */

/**
 * Products for a list of SKUs, returned in the same order as `skus`
 * (Magento returns them in its own order). Used by "Recently viewed".
 */
export async function getProductsBySkus(skus: string[]): Promise<ProductSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  if (skus.length === 0) return [];
  const data = await magentoQuery<{ products: { items: ProductSummary[] } }>(
    `query ProductsBySku($skus: [String], $pageSize: Int!) {
      products(filter: { sku: { in: $skus } }, pageSize: $pageSize) {
        items { ${PRODUCT_SUMMARY_FIELDS} }
      }
    }`,
    { skus, pageSize: skus.length },
  );
  const bySku = new Map(data.products.items.map((p) => [p.sku, p]));
  return skus.map((sku) => bySku.get(sku)).filter((p): p is ProductSummary => !!p);
}

/**
 * How many units are left, when it's low: Magento's only_x_left_in_stock.
 * null = plenty in stock (or the threshold is off in Magento).
 *
 * Cached for only a minute, separately from the product (cached for hours),
 * because stock changes with every order.
 */
export async function getLowStockQty(sku: string): Promise<number | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stock");

  const data = await magentoQuery<{
    products: { items: { stock_status: string; only_x_left_in_stock: number | null }[] };
  }>(
    `query LowStock($sku: String!) {
      products(filter: { sku: { eq: $sku } }) {
        items { stock_status only_x_left_in_stock }
      }
    }`,
    { sku },
  );
  const item = data.products.items[0];
  if (!item || item.stock_status !== "IN_STOCK") return null;
  const qty = item.only_x_left_in_stock;
  return qty && qty > 0 ? Math.floor(qty) : null;
}
