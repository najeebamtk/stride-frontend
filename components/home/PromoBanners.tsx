import Image from "next/image";
import Link from "next/link";

/**
 * Two wide promo tiles between the product rows — the break most shoe stores put
 * between one grid of products and the next, so the page doesn't read as one long list.
 *
 * Static on purpose: these are marketing slots, not catalogue data. Edit the text,
 * photo and link here (the links must point at categories that exist in Magento).
 */

const PROMOS = [
  {
    label: "Women's",
    title: "New season, new heels",
    text: "Heels, flats and boots picked for the months ahead.",
    cta: "Shop women's",
    href: "/category/womens-shoes",
    image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1200&h=800&q=80&fit=crop",
  },
  {
    label: "Kids'",
    title: "Built for the playground",
    text: "School shoes and sneakers that survive the school run.",
    cta: "Shop kids'",
    href: "/category/kids-shoes",
    image: "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=1200&h=800&q=80&fit=crop",
  },
];

export default function PromoBanners() {
  return (
    <section aria-label="Promotions" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div data-stagger className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {PROMOS.map((promo) => (
          <article
            key={promo.href}
            className="group relative isolate flex min-h-[18rem] flex-col justify-end overflow-hidden rounded-2xl bg-stone-900 p-6 text-white sm:min-h-[22rem] sm:p-8"
          >
            <Image
              src={promo.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/35 to-black/10" />

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">{promo.label}</p>
            <h3 className="mt-2 max-w-sm text-2xl font-bold tracking-tight sm:text-3xl">{promo.title}</h3>
            <p className="mt-2 max-w-sm text-sm text-white/80">{promo.text}</p>
            <Link
              href={promo.href}
              className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-stone-900 transition hover:bg-stone-200"
            >
              {promo.cta}
              <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
