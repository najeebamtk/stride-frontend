"use client";

import { useActionState, useState } from "react";
import { submitReview, type ReviewFormState } from "@/lib/review-actions";
import type { RatingMetadata } from "@/lib/types";

/**
 * "Write a review" form. Client Component for the clickable stars and the
 * success / error message; saving happens in the submitReview Server Action.
 */
export default function ReviewForm({
  sku,
  productName,
  ratings,
  defaultNickname,
}: {
  sku: string;
  productName: string;
  ratings: RatingMetadata[];
  defaultNickname: string;
}) {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(submitReview, {});
  const [open, setOpen] = useState(false);

  if (state.ok) {
    return (
      <div className="rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
        <p className="font-semibold">Thanks for your review!</p>
        <p className="mt-1">It will appear here once our team has checked it.</p>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-full border border-stone-900 px-6 py-3 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-900 hover:text-white"
      >
        Write a review
      </button>
    );
  }

  const v = state.values ?? {};
  const input =
    "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none";

  return (
    <form action={formAction} className="space-y-5 rounded-2xl border border-stone-200 p-5">
      <div>
        <p className="text-sm text-stone-500">You&apos;re reviewing</p>
        <p className="font-semibold text-stone-900">{productName}</p>
      </div>
      <input type="hidden" name="sku" value={sku} />

      {ratings.map((rating) => (
        <StarPicker key={rating.id} rating={rating} showName={ratings.length > 1} defaultValueId={v[`rating_${rating.id}`]} />
      ))}

      <div>
        <label htmlFor="review-nickname" className="mb-1.5 block text-sm font-medium text-stone-900">Your name</label>
        <input id="review-nickname" name="nickname" defaultValue={v.nickname ?? defaultNickname} maxLength={60} className={input} />
      </div>
      <div>
        <label htmlFor="review-summary" className="mb-1.5 block text-sm font-medium text-stone-900">Title</label>
        <input id="review-summary" name="summary" defaultValue={v.summary} maxLength={120} placeholder="Sum it up in a few words" className={input} />
      </div>
      <div>
        <label htmlFor="review-text" className="mb-1.5 block text-sm font-medium text-stone-900">Your review</label>
        <textarea id="review-text" name="text" defaultValue={v.text} rows={4} placeholder="Fit, comfort, quality… what should other shoppers know?" className={input} />
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-stone-700 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Submit review"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm font-medium text-stone-500 hover:text-stone-900">
          Cancel
        </button>
      </div>
    </form>
  );
}

/** 1–5 clickable stars. Each star is a hidden radio button, so it works as a normal form field. */
function StarPicker({
  rating,
  showName,
  defaultValueId,
}: {
  rating: RatingMetadata;
  showName: boolean;
  defaultValueId?: string;
}) {
  const values = rating.values; // already sorted 1 → 5 by Magento
  const initial = values.findIndex((x) => x.value_id === defaultValueId);
  const [chosen, setChosen] = useState(initial);
  const [hover, setHover] = useState(-1);
  const lit = hover >= 0 ? hover : chosen;
  const words = ["Poor", "Fair", "Good", "Very good", "Excellent"];

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-stone-900">
        {showName ? rating.name : "Your rating"}
      </legend>
      <div className="flex items-center gap-3">
        <div className="flex" onMouseLeave={() => setHover(-1)}>
          {values.map((val, i) => (
            <label key={val.value_id} className="cursor-pointer p-0.5" onMouseEnter={() => setHover(i)}>
              <input
                type="radio"
                name={`rating_${rating.id}`}
                value={val.value_id}
                checked={chosen === i}
                onChange={() => setChosen(i)}
                className="peer sr-only"
              />
              <span className="sr-only">{val.value} star{val.value === "1" ? "" : "s"}</span>
              <svg
                width="28"
                height="28"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                className={`rounded transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-stone-900 ${i <= lit ? "text-amber-500" : "text-stone-200"}`}
              >
                <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
              </svg>
            </label>
          ))}
        </div>
        <span className="text-sm text-stone-500">{lit >= 0 ? words[Math.min(lit, 4)] : "Tap to rate"}</span>
      </div>
    </fieldset>
  );
}
