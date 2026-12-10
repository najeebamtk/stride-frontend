import { Suspense } from "react";
import Link from "next/link";
import { getMegaMenuData } from "@/lib/catalog";
import { routes } from "@/lib/format";
import { site } from "@/lib/site";
import { AccountLink, AccountLinkView, CartLink, CartLinkView, WishlistLink, WishlistLinkView } from "./HeaderUserLinks";
import MegaMenuItem from "./MegaMenuItem";
import MobileMenu from "./MobileMenu";
import SearchBox from "./SearchBox";

export default async function Header() {
  const categories = await getMegaMenuData();

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        {/* Phones and tablets: the ☰ accordion menu. Only names and links are sent
            to the browser, not the products the desktop mega menu shows. */}
        <MobileMenu
          categories={categories.map(({ id, name, url_path, children }) => ({
            id,
            name,
            url_path,
            children: children.map((c) => ({ id: c.id, name: c.name, url_path: c.url_path })),
          }))}
        />

        <Link href="/" className="shrink-0 text-lg font-bold tracking-tight text-stone-900">
          {site.name}
        </Link>

        {/* Desktop nav: from 1024px (lg:). Below that, phones AND tablets get the
            hamburger menu, because at 768px the four names wrapped onto two lines. */}
        <nav aria-label="Main" className="hidden h-full lg:block">
          <ul className="flex h-full items-stretch">
            {categories.map((cat) => (
              <MegaMenuItem key={cat.id} category={cat} />
            ))}
            <li className="flex items-stretch">
              <Link
                href={routes.giftCards}
                className="flex items-center whitespace-nowrap px-4 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
              >
                Gift cards
              </Link>
            </li>
          </ul>
        </nav>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-3">
          <SearchBox className="hidden w-56 lg:block xl:w-64" />
          <Link href={routes.search} aria-label="Search" className="rounded-full p-2 text-stone-500 hover:text-stone-900 lg:hidden">
            <SearchIcon />
          </Link>
          {/* Dynamic (reads cookies) — streamed in behind Suspense */}
          <Suspense fallback={<AccountLinkView signedIn={false} />}>
            <AccountLink />
          </Suspense>
          <Suspense fallback={<WishlistLinkView count={0} />}>
            <WishlistLink />
          </Suspense>
          <Suspense fallback={<CartLinkView count={0} />}>
            <CartLink />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/* ——— Icons ——— */
function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" />
    </svg>
  );
}
