"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { fetchSearchSuggestions } from "@/lib/search-actions";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import type { ProductSummary } from "@/lib/types";

/**
 * Header search with live suggestions (like Magento's quick search dropdown).
 *
 *  - Typing (2+ letters) → after a short pause, asks the server for 5 matching products.
 *  - Enter, or "See all results" → /search?q=… (the full results page).
 *  - Clicking a suggestion → that product page.
 *  - ↑ / ↓ move through suggestions, Esc closes.
 */
export default function SearchBox({ className = "" }: { className?: string }) {
  const router = useRouter();
  const listId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const [term, setTerm] = useState("");
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pending, startTransition] = useTransition();
  /** The term the current suggestions belong to (so we don't show stale results). */
  const [shownFor, setShownFor] = useState("");

  const q = term.trim();

  // Fetch suggestions 250 ms after the shopper stops typing.
  useEffect(() => {
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        const result = await fetchSearchSuggestions(q);
        setItems(result.items);
        setTotal(result.total);
        setShownFor(q);
        setActive(-1);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // No "close when the URL changes" effect here on purpose: reading the URL
  // (usePathname) would force this header component behind <Suspense>
  // because of cacheComponents. Every way out already closes the panel itself:
  // Enter / "See all results" (goToResults), clicking a suggestion (onClick),
  // and clicking anywhere else (the outside-click listener above).

  function goToResults() {
    if (!q) return;
    setOpen(false);
    input.current?.blur();
    router.push(`${routes.search}?q=${encodeURIComponent(q)}`);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!showPanel || items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      setOpen(false);
      router.push(routes.product(items[active].url_key));
    }
  }

  const ready = q.length >= 2 && shownFor === q;
  const showPanel = open && q.length >= 2;

  return (
    <div ref={wrapper} className={`relative ${className}`}>
      <form
        role="search"
        action={routes.search}
        onSubmit={(e) => {
          e.preventDefault();
          goToResults();
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">Search products</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-stone-400">
            <SearchIcon />
          </span>
          <input
            ref={input}
            id={`${listId}-input`}
            name="q"
            type="search"
            autoComplete="off"
            placeholder="Search shoes…"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={showPanel}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            className="w-full rounded-full border border-stone-300 bg-stone-50 py-2 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
          />
        </div>
      </form>

      {/* Suggestions panel */}
      {showPanel && (
        <div className="absolute right-0 top-full z-[60] mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
          {!ready ? (
            <p className="px-4 py-5 text-sm text-stone-500">Searching…</p>
          ) : items.length === 0 ? (
            <div className="px-4 py-5 text-sm">
              <p className="font-medium text-stone-900">No products found for “{q}”</p>
              <p className="mt-1 text-stone-500">Check the spelling or try a shorter word.</p>
            </div>
          ) : (
            <>
              <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Products
              </p>
              <ul id={listId} role="listbox" className={pending ? "opacity-60" : ""}>
                {items.map((p, i) => {
                  const price = p.price_range.minimum_price;
                  const onSale = price.final_price.value < price.regular_price.value;
                  const image = p.small_image?.url;
                  return (
                    <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                      <Link
                        href={routes.product(p.url_key)}
                        onClick={() => setOpen(false)}
                        onMouseEnter={() => setActive(i)}
                        className={`flex items-center gap-3 px-4 py-2.5 ${i === active ? "bg-stone-100" : ""}`}
                      >
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                          {isRealImage(image) && (
                            <Image src={image} alt="" fill sizes="48px" className="object-cover" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-stone-900">{p.name}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-sm">
                            <span className={onSale ? "font-semibold text-red-600" : "text-stone-600"}>
                              {formatPrice(price.final_price)}
                            </span>
                            {onSale && (
                              <span className="text-xs text-stone-400 line-through">{formatPrice(price.regular_price)}</span>
                            )}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={goToResults}
                className="flex w-full items-center justify-between border-t border-stone-200 px-4 py-3 text-sm font-semibold text-stone-900 hover:bg-stone-50"
              >
                <span>See all {total} result{total === 1 ? "" : "s"} for “{q}”</span>
                <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" />
    </svg>
  );
}
