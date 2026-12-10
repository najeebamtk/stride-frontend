"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import type { MegaMenuParent } from "@/lib/catalog";

type Sub = MegaMenuParent["children"][number];
type Product = Sub["products"][number];

/**
 * One top-level nav item with its mega menu (desktop) — Nike / Zalando style.
 *
 *   ┌──────────────────────────────────────────────────────────────────┐
 *   │ WOMEN'S SHOES   │  Heels                          Shop all →      │
 *   │ ▌Heels        → │  [img]   [img]   [img]   [img]   [img]           │
 *   │  Flats          │  Name    Name    Name    Name    Name            │
 *   │  Sneakers       │  $79     $64     $89     $72     $95             │
 *   │  …              │                                                  │
 *   │  View all       │                                                  │
 *   └──────────────────────────────────────────────────────────────────┘
 *
 * Hover a top category → the panel opens with its subcategories on the left.
 * Hover a subcategory  → its products show on the right (the first one is
 * selected by default so the panel is never empty).
 *
 * Client component because it keeps browser state ("open?", "which subcategory?") —
 * like a Knockout observable in Luma's menu widget. The data comes from the server.
 */
export default function MegaMenuItem({ category }: { category: MegaMenuParent }) {
  const subs = category.children;
  const hasSubs = subs.length > 0;

  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<Sub["id"] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active = subs.find((s) => s.id === activeId) ?? subs[0];

  function clearTimer() {
    if (timer.current) clearTimeout(timer.current);
  }

  /** Short delay before opening, so sweeping the mouse across the nav doesn't flash panels. */
  function openSoon() {
    clearTimer();
    timer.current = setTimeout(() => setOpen(true), 90);
  }

  /** Short delay before closing, so moving down into the panel doesn't shut it. */
  function closeSoon() {
    clearTimer();
    timer.current = setTimeout(() => {
      setOpen(false);
      setActiveId(null);
    }, 150);
  }

  /** A link was clicked → close and drop focus, so the panel can't reappear on the next page. */
  function closeNow() {
    clearTimer();
    setOpen(false);
    setActiveId(null);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  return (
    // No `relative` here on purpose: the panel positions itself against the sticky
    // <header>, so it spans the full width and starts exactly at the header's bottom edge.
    <li
      className="flex items-stretch"
      onMouseEnter={openSoon}
      onMouseLeave={closeSoon}
      onKeyDown={(e) => e.key === "Escape" && closeNow()}
    >
      <Link
        href={routes.category(category.url_path)}
        onClick={closeNow}
        onFocus={() => setOpen(true)}
        aria-expanded={hasSubs ? open : undefined}
        className={`relative flex items-center whitespace-nowrap px-4 text-sm font-medium transition-colors ${
          open ? "text-stone-900" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        {category.name}
        <span
          className={`absolute inset-x-4 bottom-0 h-0.5 origin-left bg-stone-900 transition-transform duration-200 ${
            open ? "scale-x-100" : "scale-x-0"
          }`}
        />
      </Link>

      {hasSubs && (
        <div
          className={`absolute inset-x-0 top-full z-50 border-t border-stone-200 bg-white shadow-[0_24px_48px_-12px_rgba(0,0,0,0.12)] transition duration-200 ${
            open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
          }`}
        >
          <div className="mx-auto flex max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Left rail: subcategories */}
            <nav aria-label={`${category.name} categories`} className="w-60 shrink-0 border-r border-stone-100 py-8 pr-6">
              <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                {category.name}
              </p>
              <ul>
                {subs.map((sub) => {
                  const isActive = sub.id === active?.id;
                  return (
                    <li key={sub.id}>
                      <Link
                        href={routes.category(sub.url_path)}
                        onClick={closeNow}
                        onMouseEnter={() => setActiveId(sub.id)}
                        onFocus={() => setActiveId(sub.id)}
                        className={`relative flex items-center justify-between rounded-md px-3 py-2.5 text-[15px] transition-colors ${
                          isActive
                            ? "bg-stone-50 font-semibold text-stone-900"
                            : "text-stone-500 hover:text-stone-900"
                        }`}
                      >
                        <span
                          className={`absolute inset-y-2 left-0 w-0.5 rounded-full bg-stone-900 transition-opacity ${
                            isActive ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        {sub.name}
                        <ArrowRight
                          className={`h-4 w-4 transition ${
                            isActive ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 border-t border-stone-100 px-3 pt-5">
                <Link
                  href={routes.category(category.url_path)}
                  onClick={closeNow}
                  className="text-sm font-semibold text-stone-900 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-900"
                >
                  View all {category.name}
                </Link>
              </div>
            </nav>

            {/* Right: products of the selected subcategory */}
            {active && (
              <section className="min-w-0 flex-1 py-8 pl-10">
                <div className="mb-5 flex items-baseline justify-between">
                  <h3 className="text-lg font-semibold tracking-tight text-stone-900">{active.name}</h3>
                  <Link
                    href={routes.category(active.url_path)}
                    onClick={closeNow}
                    className="group/all inline-flex items-center gap-1 text-sm font-medium text-stone-900"
                  >
                    Shop all {active.name}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover/all:translate-x-0.5" />
                  </Link>
                </div>

                {active.products.length > 0 ? (
                  <ul className="grid grid-cols-4 gap-5 xl:grid-cols-5">
                    {active.products.slice(0, 5).map((product, i) => (
                      <li key={product.id} className={i === 4 ? "hidden xl:block" : undefined}>
                        <MenuProductCard product={product} onNavigate={closeNow} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex h-48 items-center justify-center rounded-lg bg-stone-50 text-sm text-stone-400">
                    New styles coming soon.
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Compact product card for the menu: square photo, name, price. */
function MenuProductCard({ product, onNavigate }: { product: Product; onNavigate: () => void }) {
  const { regular_price, final_price, discount } = product.price_range.minimum_price;
  const onSale = (discount?.percent_off ?? 0) > 0;
  const imageUrl = product.small_image?.url;

  return (
    <Link href={routes.product(product.url_key)} onClick={onNavigate} className="group/card block">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-stone-100">
        {isRealImage(imageUrl) ? (
          <Image
            src={imageUrl}
            alt={product.small_image?.label || product.name}
            fill
            sizes="180px"
            className="object-cover transition duration-500 group-hover/card:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-stone-400">No image</div>
        )}
        {onSale && (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
            −{Math.round(discount!.percent_off)}%
          </span>
        )}
      </div>
      <p className="mt-2.5 line-clamp-1 text-sm font-medium text-stone-900 group-hover/card:underline">
        {product.name}
      </p>
      <p className="mt-0.5 flex items-baseline gap-1.5 text-sm">
        <span className={onSale ? "font-semibold text-red-600" : "text-stone-600"}>
          {formatPrice(final_price)}
        </span>
        {onSale && <span className="text-xs text-stone-400 line-through">{formatPrice(regular_price)}</span>}
      </p>
    </Link>
  );
}

function ArrowRight({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
    </svg>
  );
}
