import { unstable_rethrow } from "next/navigation";
import CartLinkView from "@/components/cart/CartLinkView";
import MiniCart from "@/components/cart/MiniCart";
import { getCart } from "@/lib/cart-data";
import Link from "next/link";
import { getCustomerFirstName, isSignedIn } from "@/lib/customer";
import { routes } from "@/lib/format";
import { getWishlist } from "@/lib/wishlist";
import { HeartIcon } from "@/components/wishlist/WishlistButton";
import AccountMenu from "./AccountMenu";

/**
 * The account + bag icons in the header.
 *
 * These read cookies (who is logged in, which cart), so they're "dynamic":
 * Header.tsx wraps them in <Suspense>. The rest of the header stays cached and
 * shows instantly; these two pop in a moment later — like Magento's
 * customer-data sections that load the mini-cart after the page.
 */

export async function AccountLink() {
  const signedIn = await isSignedIn();
  let firstName: string | null = null;
  if (signedIn) {
    try {
      firstName = await getCustomerFirstName();
    } catch (error) {
      unstable_rethrow(error);
      // Magento hiccup → still show the account menu, just without the name.
      console.warn("[header] customer name unavailable:", error);
    }
  }
  return <AccountMenu signedIn={signedIn} firstName={firstName} />;
}

/** Placeholder shown for a split second while AccountLink loads (Suspense fallback). */
export function AccountLinkView({ signedIn }: { signedIn: boolean }) {
  return <AccountMenu signedIn={signedIn} firstName={null} />;
}

/** Loads the cart on the server and hands it to the slide-out MiniCart. */
export async function CartLink() {
  let cart = null;
  try {
    cart = await getCart();
  } catch (error) {
    // Let Next.js's own internal signals (used while prerendering) pass through.
    unstable_rethrow(error);
    // Never break the header because Magento hiccuped.
    console.error("[header] cart unavailable:", error);
  }
  return <MiniCart cart={cart} />;
}

/**
 * Heart icon with the number of saved items (Luma's "My Wish List (3)" link).
 * Guests have no wishlist, so their heart goes straight to sign-in (and back to
 * the wishlist afterwards) instead of to a page that would only redirect them.
 */
export async function WishlistLink() {
  if (!(await isSignedIn())) {
    return <WishlistLinkView count={0} href={`${routes.login}?redirect=${encodeURIComponent(routes.wishlist)}`} />;
  }

  let count = 0;
  try {
    count = (await getWishlist())?.items.length ?? 0;
  } catch (error) {
    unstable_rethrow(error);
    console.warn("[header] wishlist unavailable:", error);
  }
  return <WishlistLinkView count={count} />;
}

export function WishlistLinkView({ count, href = routes.wishlist }: { count: number; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={count > 0 ? `Wishlist, ${count} item${count === 1 ? "" : "s"}` : "Wishlist"}
      className="relative hidden rounded-full p-2 text-stone-500 hover:text-stone-900 sm:block"
    >
      <HeartIcon size={20} />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export { CartLinkView };
