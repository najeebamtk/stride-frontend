"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { routes } from "@/lib/format";
import SearchBox from "./SearchBox";

export type MobileMenuCategory = {
  id: number;
  name: string;
  url_path: string;
  children: { id: number; name: string; url_path: string }[];
};

/**
 * The ☰ menu for phones and tablets (hidden from 1024px, where the mega menu shows).
 *
 * An "accordion": each main category (Men's, Women's…) is a closed row. Tap it to
 * open its subcategories, tap a subcategory to go to its product list. Opening one
 * row closes the others, so the menu always fits on one screen.
 *
 * Built on HTML <details> elements, which open and close by themselves:
 *   - the outer <details> is the whole menu (its <summary> is the ☰ button)
 *   - each category row is another <details>; giving them all the same `name`
 *     makes the browser keep only one open at a time
 *
 * It's a Client Component only for two small jobs the browser can't do alone:
 * close the menu after a link is tapped (Next.js changes page without a reload,
 * so the menu would otherwise stay open) and close it with the Escape key.
 */
export default function MobileMenu({ categories }: { categories: MobileMenuCategory[] }) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  function close() {
    const menu = menuRef.current;
    if (!menu?.open) return;
    menu.open = false;
    // Fold every category row again, so the menu opens tidy next time.
    menu.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((d) => (d.open = false));
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menuRef.current?.open) return;
      close();
      menuRef.current.querySelector("summary")?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <details
      ref={menuRef}
      className="group/mob lg:hidden"
      // A tapped link (or a submitted search) means the shopper is going somewhere: close.
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) close();
      }}
      onSubmit={close}
    >
      <summary
        aria-label="Menu"
        className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full text-stone-500 hover:text-stone-900 [&::-webkit-details-marker]:hidden"
      >
        <span className="group-open/mob:hidden"><MenuIcon /></span>
        <span className="hidden group-open/mob:block"><CloseIcon /></span>
      </summary>

      {/* Hangs from the bottom of the header (the sticky header is its positioning parent). */}
      <div className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-stone-200 bg-white shadow-lg">
        <div className="mx-auto max-w-2xl px-4 pb-8 pt-5 sm:px-6">
          <SearchBox className="mb-4" />

          <ul className="border-t border-stone-200">
            {categories.map((cat) => (
              <li key={cat.id} className="border-b border-stone-200">
                <details name="mobile-menu-category" className="group/acc">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-stone-900 [&::-webkit-details-marker]:hidden">
                    {cat.name}
                    <PlusIcon />
                  </summary>

                  <ul className="pb-3">
                    <li>
                      <Link
                        href={routes.category(cat.url_path)}
                        className="flex min-h-11 items-center rounded-lg px-3 text-[15px] font-medium text-stone-900 underline decoration-stone-300 underline-offset-4 hover:bg-stone-50"
                      >
                        Shop all {cat.name}
                      </Link>
                    </li>
                    {cat.children.map((sub) => (
                      <li key={sub.id}>
                        <Link
                          href={routes.category(sub.url_path)}
                          className="flex min-h-11 items-center justify-between rounded-lg px-3 text-[15px] text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                        >
                          {sub.name}
                          <ChevronRight />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
            <li className="border-b border-stone-200">
              <Link href={routes.giftCards} className="flex min-h-14 items-center text-base font-semibold text-stone-900">
                Gift cards
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </details>
  );
}

/* ——— Icons ——— */
function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
/** "+" that turns into "×" (rotates 45°) while its row is open. */
function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-stone-400 transition-transform duration-200 group-open/acc:rotate-45">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-stone-300">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
