import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import { getWishlist } from "@/lib/wishlist";
import type { WishlistItem } from "@/lib/types";
import { RemoveFromWishlistButton, WishlistCardActions } from "@/components/wishlist/WishlistItemActions";

export const metadata: Metadata = { title: "My wishlist" };

/** /account/wishlist — Magento's "My Wish List" (wishlist/index/index). */
export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-10">
      <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
        <Link href={routes.account} className="hover:text-stone-900">My account</Link>
        <span className="mx-2 text-stone-300">/</span>
        <span className="text-stone-900">My wishlist</span>
      </nav>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">My wishlist</h1>

      <Suspense fallback={<WishlistSkeleton />}>
        <WishlistContent />
      </Suspense>
    </div>
  );
}

async function WishlistContent() {
  const wishlist = await getWishlist();
  // Guest (or expired session): show a sign-in prompt rather than calling redirect()
  // here. Redirecting from inside a streaming <Suspense> section makes React's dev
  // timing tracker crash ("cannot have a negative time stamp").
  if (!wishlist) return <SignInPrompt />;

  const { items } = wishlist;

  if (items.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-stone-300 px-6 py-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-500">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" />
          </svg>
        </span>
        <p className="mt-4 text-base font-medium text-stone-900">Your wishlist is empty</p>
        <p className="mt-1 text-sm text-stone-500">Tap the heart on any product to save it here for later.</p>
        <Link href="/" className="mt-6 rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-2 text-sm text-stone-500">
        {items.length} saved item{items.length === 1 ? "" : "s"}
      </p>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <WishlistCard key={item.id} item={item} />
        ))}
      </ul>
    </>
  );
}

function WishlistCard({ item }: { item: WishlistItem }) {
  const p = item.product;
  const { regular_price, final_price, discount } = p.price_range.minimum_price;
  const onSale = (discount?.percent_off ?? 0) > 0;
  const image = p.small_image?.url;
  const inStock = p.stock_status !== "OUT_OF_STOCK";

  return (
    <li className="flex flex-col">
      <div className="relative">
        <Link href={routes.product(p.url_key)} className="group block">
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-100">
            {isRealImage(image) ? (
              <Image
                src={image}
                alt={p.small_image?.label || p.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className={`object-cover transition duration-700 group-hover:scale-[1.04] ${inStock ? "" : "opacity-50"}`}
              />
            ) : (
              <span className="flex h-full items-center justify-center text-sm text-stone-400">No image</span>
            )}
          </div>
        </Link>
        <RemoveFromWishlistButton itemId={item.id} productName={p.name} />
      </div>

      <div className="mt-4 flex flex-1 flex-col px-0.5">
        <Link href={routes.product(p.url_key)} className="line-clamp-2 text-sm font-medium leading-snug text-stone-900 hover:underline">
          {p.name}
        </Link>
        <p className="mt-1.5 flex items-baseline gap-2 text-sm tabular-nums">
          <span className={`font-semibold ${onSale ? "text-red-600" : "text-stone-900"}`}>{formatPrice(final_price)}</span>
          {onSale && <span className="text-stone-400 line-through">{formatPrice(regular_price)}</span>}
        </p>
        <div className="mt-auto pt-4">
          <WishlistCardActions
            itemId={item.id}
            sku={p.sku}
            urlKey={p.url_key}
            needsOptions={p.__typename === "ConfigurableProduct"}
            inStock={inStock}
          />
        </div>
      </div>
    </li>
  );
}

function SignInPrompt() {
  const loginHref = `${routes.login}?redirect=${encodeURIComponent(routes.wishlist)}`;
  return (
    <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-stone-300 px-6 py-20 text-center">
      <p className="text-base font-medium text-stone-900">Sign in to see your wishlist</p>
      <p className="mt-1 text-sm text-stone-500">Save your favourite shoes and find them on any device.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={loginHref} className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
          Sign in
        </Link>
        <Link href={routes.register} className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold hover:border-stone-900">
          Create account
        </Link>
      </div>
    </div>
  );
}

function WishlistSkeleton() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i}>
          <div className="aspect-[4/5] animate-pulse rounded-xl bg-stone-100" />
          <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-stone-200" />
          <div className="mt-2 h-4 w-1/4 animate-pulse rounded bg-stone-200" />
          <div className="mt-4 h-10 animate-pulse rounded-full bg-stone-100" />
        </div>
      ))}
    </div>
  );
}
