import Link from "next/link";
import { routes } from "@/lib/format";

/**
 * Plain bag link with a count badge. Used while the header's cart is still
 * loading, and on /cart and /checkout where a drawer would repeat the page.
 */
export default function CartLinkView({ count }: { count: number }) {
  return (
    <Link
      href={routes.cart}
      aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
      className="relative rounded-full p-2 text-stone-500 hover:text-stone-900"
    >
      <BagIcon />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function BagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
    </svg>
  );
}

