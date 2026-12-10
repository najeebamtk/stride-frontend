"use server";

import { magentoQuery } from "./magento";
import { getRatingsMetadata } from "./reviews";
import { getCustomerToken } from "./session";

/**
 * "Write a review" form → Magento createProductReview.
 *
 * Like Luma's review form: a signed-in customer's review is linked to their
 * account (we send their token); guests can review too if
 * Stores → Configuration → Catalog → Product Reviews → Allow Guests to Write Reviews = Yes.
 */

export type ReviewFormState = {
  ok?: boolean;
  error?: string;
  values?: Record<string, string>;
};

const RATING_PREFIX = "rating_";

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export async function submitReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  const sku = field(formData, "sku");
  const values = {
    nickname: field(formData, "nickname"),
    summary: field(formData, "summary"),
    text: field(formData, "text"),
  };

  // Chosen stars: one form field per rating, e.g. rating_MQ== → value_id.
  const ratings: { id: string; value_id: string }[] = [];
  for (const [key, val] of formData.entries()) {
    if (key.startsWith(RATING_PREFIX) && typeof val === "string" && val) {
      ratings.push({ id: key.slice(RATING_PREFIX.length), value_id: val });
    }
  }
  // Keep the chosen stars if we have to show an error.
  const echo: Record<string, string> = { ...values };
  for (const r of ratings) echo[RATING_PREFIX + r.id] = r.value_id;

  if (!sku) return { error: "Something went wrong. Please reload the page.", values: echo };

  try {
    const active = await getRatingsMetadata();
    const missingStars = active.filter((r) => !ratings.some((x) => x.id === r.id));
    if (missingStars.length) {
      return { error: `Please choose a star rating${active.length > 1 ? ` for ${missingStars.map((r) => r.name).join(", ")}` : ""}.`, values: echo };
    }
  } catch {
    // Metadata unavailable: let Magento validate instead.
  }

  const missing = [
    !values.nickname && "your name",
    !values.summary && "a title",
    !values.text && "your review",
  ].filter(Boolean);
  if (missing.length) return { error: `Please add ${missing.join(", ")}.`, values: echo };
  if (values.text.length < 10) return { error: "Your review is a bit short. Tell others a little more.", values: echo };

  try {
    const token = await getCustomerToken();
    await magentoQuery(
      `mutation CreateReview($input: CreateProductReviewInput!) {
        createProductReview(input: $input) { review { nickname } }
      }`,
      { input: { sku, ...values, ratings } },
      { token },
    );
    return { ok: true };
  } catch (error) {
    console.warn("[reviews] createProductReview failed:", error instanceof Error ? error.message : error);
    const message = error instanceof Error ? error.message.replace(/^Magento GraphQL error: /, "") : "";
    return { error: message || "Couldn't submit your review. Please try again.", values: echo };
  }
}
