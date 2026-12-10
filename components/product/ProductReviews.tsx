import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { getCustomerFirstName } from "@/lib/customer";
import { formatOrderDate } from "@/lib/format";
import { getProductReviews, getRatingsMetadata } from "@/lib/reviews";
import type { ProductReview, RatingMetadata } from "@/lib/types";
import ReviewForm from "./ReviewForm";
import StarRating from "./StarRating";

/** How many reviews show before "Show all reviews". */
const VISIBLE = 4;

/* ------------------------------------------------------------------ */
/* Stars + count under the product name (links down to #reviews)       */
/* ------------------------------------------------------------------ */

export async function RatingSummaryLink({ sku }: { sku: string }) {
  const data = await safe(() => getProductReviews(sku), null);
  const count = data?.review_count ?? 0;

  if (count === 0) {
    return (
      <a href="#reviews" className="text-sm text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
        Be the first to review
      </a>
    );
  }
  return (
    <a href="#reviews" className="group inline-flex items-center gap-2 text-sm">
      <StarRating percent={data!.rating_summary} />
      <span className="font-semibold tabular-nums text-stone-900">{(data!.rating_summary / 20).toFixed(1)}</span>
      <span className="text-stone-500 underline-offset-4 group-hover:text-stone-900 group-hover:underline">
        {count} review{count === 1 ? "" : "s"}
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* The full "Reviews" section                                           */
/* ------------------------------------------------------------------ */

export default async function ProductReviews({ sku, productName }: { sku: string; productName: string }) {
  const [data, ratings] = await Promise.all([
    safe(() => getProductReviews(sku), null),
    safe(() => getRatingsMetadata(), [] as RatingMetadata[]),
  ]);
  const reviews = data?.reviews.items ?? [];
  const count = data?.review_count ?? 0;
  const average = data?.rating_summary ?? 0;

  // "5 ★ ████ 8" bars, counted from the reviews we loaded.
  const bars = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => Math.round(r.average_rating / 20) === stars).length,
  }));
  const barTotal = Math.max(1, reviews.length);

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-20 scroll-mt-24 border-t border-stone-200 pt-12">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[320px_1fr]">
        {/* Left: summary + write a review */}
        <div>
          <h2 id="reviews-heading" className="text-2xl font-semibold tracking-tight text-stone-900">
            Reviews
          </h2>

          {count > 0 ? (
            <>
              <div className="mt-4 flex items-center gap-3">
                <span className="text-4xl font-bold tabular-nums text-stone-900">{(average / 20).toFixed(1)}</span>
                <div>
                  <StarRating percent={average} size={18} />
                  <p className="mt-1 text-sm text-stone-500">
                    Based on {count} review{count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <ul className="mt-6 space-y-2">
                {bars.map((b) => (
                  <li key={b.stars} className="flex items-center gap-3 text-sm">
                    <span className="w-8 tabular-nums text-stone-600">{b.stars} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                      <span className={`block h-full rounded-full bg-amber-500 ${BAR[Math.round((b.count / barTotal) * 10)]}`} />
                    </span>
                    <span className="w-6 text-right tabular-nums text-stone-500">{b.count}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-sm text-stone-500">No reviews yet. Share your thoughts with other shoppers.</p>
          )}

          <div className="mt-8">
            <Suspense fallback={<ReviewForm sku={sku} productName={productName} ratings={ratings} defaultNickname="" />}>
              <ReviewFormWithName sku={sku} productName={productName} ratings={ratings} />
            </Suspense>
          </div>
        </div>

        {/* Right: the reviews */}
        <div className="min-w-0">
          {reviews.length === 0 ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 px-6 py-12 text-center">
              <StarRating percent={0} size={22} />
              <p className="mt-3 font-medium text-stone-900">Be the first to review {productName}</p>
              <p className="mt-1 text-sm text-stone-500">Your review helps others pick the right pair.</p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-stone-200">
                {reviews.slice(0, VISIBLE).map((r, i) => (
                  <ReviewItem key={i} review={r} />
                ))}
              </ul>
              {reviews.length > VISIBLE && (
                <details className="group">
                  <summary className="mt-2 inline-flex cursor-pointer list-none rounded-full border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-900 hover:border-stone-900 group-open:hidden [&::-webkit-details-marker]:hidden">
                    Show all {reviews.length} reviews
                  </summary>
                  <ul className="divide-y divide-stone-200 border-t border-stone-200">
                    {reviews.slice(VISIBLE).map((r, i) => (
                      <ReviewItem key={i} review={r} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function ReviewItem({ review }: { review: ProductReview }) {
  return (
    <li className="py-6 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StarRating percent={review.average_rating} />
        <time className="text-xs text-stone-400">{formatOrderDate(review.created_at)}</time>
      </div>
      <h3 className="mt-3 font-semibold text-stone-900">{review.summary}</h3>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-stone-600">{review.text}</p>
      <p className="mt-3 text-xs font-medium text-stone-500">{review.nickname}</p>
    </li>
  );
}

/** Pre-fills the name for signed-in shoppers (reads cookies, hence its own Suspense). */
async function ReviewFormWithName({
  sku,
  productName,
  ratings,
}: {
  sku: string;
  productName: string;
  ratings: RatingMetadata[];
}) {
  const firstName = await safe(() => getCustomerFirstName(), null);
  return <ReviewForm sku={sku} productName={productName} ratings={ratings} defaultNickname={firstName ?? ""} />;
}

/** Reviews must never break the product page: on a Magento error, show the fallback. */
async function safe<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    unstable_rethrow(error);
    console.warn("[reviews] unavailable:", error instanceof Error ? error.message : error);
    return fallback;
  }
}

/** Bar widths in 10% steps, written out so Tailwind includes them. */
const BAR = [
  "w-0", "w-[10%]", "w-[20%]", "w-[30%]", "w-[40%]", "w-[50%]",
  "w-[60%]", "w-[70%]", "w-[80%]", "w-[90%]", "w-full",
];
