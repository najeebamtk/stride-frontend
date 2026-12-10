import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { magentoQuery } from "./magento";
import type { ProductReviewsData, RatingMetadata } from "./types";

/**
 * Product reviews (Magento_Review / Magento_ReviewGraphQl).
 *
 * Magento only returns APPROVED reviews here. A new review is "Pending" until
 * an admin approves it in Marketing → User Content → All Reviews, the same as Luma.
 *
 * Cached for a few minutes: reviews change rarely, and the PDP stays fast.
 */
export async function getProductReviews(sku: string): Promise<ProductReviewsData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("reviews", `reviews-${sku}`);

  const data = await magentoQuery<{ products: { items: ProductReviewsData[] } }>(
    `query ProductReviews($sku: String!) {
      products(filter: { sku: { eq: $sku } }) {
        items {
          rating_summary
          review_count
          reviews(pageSize: 50) {
            items {
              nickname
              summary
              text
              created_at
              average_rating
              ratings_breakdown { name value }
            }
          }
        }
      }
    }`,
    { sku },
  );
  return data.products.items[0] ?? null;
}

/**
 * The active ratings (Stores → Rating) and their star values, needed to build
 * the star picker. Empty if no rating is active in Magento.
 */
export async function getRatingsMetadata(): Promise<RatingMetadata[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");

  const data = await magentoQuery<{ productReviewRatingsMetadata: { items: RatingMetadata[] } }>(
    `query RatingsMetadata {
      productReviewRatingsMetadata {
        items { id name values { value_id value } }
      }
    }`,
  );
  return data.productReviewRatingsMetadata.items;
}
