import Image from "next/image";
import Link from "next/link";
import Countdown from "@/components/home/Countdown";
import { getCurrentDeal } from "@/lib/catalog";

/**
 * Full-width dark promotional banner for the sale that's actually running.
 *
 * Everything on it comes from Magento, so it never promises more than the catalog offers:
 *   - No discounted products → the banner isn't shown at all.
 *   - Headline → the real biggest discount ("Up to 30% off").
 *   - Countdown → only when the deal has an end date ("Special Price To" in admin).
 * The CTA scrolls to "Trending now", which lists the biggest discounts first.
 */
export default async function OfferBanner() {
  const deal = await getCurrentDeal();
  if (!deal) return null;
  const endDate = deal.endsOn ? formatEndDate(deal.endsOn) : null;

  return (
    <section className="relative isolate overflow-hidden bg-dark">
      {/* Photo fills the banner on phones (dimmed), and only the right half on desktop. */}
      <div className="absolute inset-0 -z-10 lg:left-1/2">
        <Image
          src="https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=1600&q=80&fit=crop"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover opacity-35 lg:opacity-100"
        />
      </div>
      {/* Fade the photo into the dark background behind the text. */}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-dark via-dark/90 to-dark/40 lg:via-dark lg:via-50% lg:to-transparent" />

      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            {endDate ? "Limited-time offer" : "On sale now"}
          </span>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight text-white sm:text-5xl">
            Up to <span className="text-accent">{deal.percentOff}% off</span>
            {endDate ? " for a limited time" : " selected styles"}
          </h2>
          <p className="mt-4 text-base text-dark-text sm:text-lg">
            Markdowns on sneakers, formals and everyday favourites.
            {endDate && <> Sale prices end on {endDate}.</>}
          </p>

          {deal.endsOn && (
            <div className="mt-8">
              <Countdown endsOn={deal.endsOn} />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#trending"
              className="group inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-accent/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-xl hover:shadow-accent/40"
            >
              Shop the deals
              <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="#new-arrivals"
              className="inline-flex items-center rounded-full border border-white/25 px-7 py-3.5 text-sm font-semibold text-white transition-colors duration-200 hover:border-white hover:bg-white hover:text-stone-900"
            >
              See new arrivals
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "2026-12-15" → "Tuesday 15 December". Built from parts, so no timezone shift. */
function formatEndDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}
