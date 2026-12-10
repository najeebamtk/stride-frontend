"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toggleWishlist } from "@/lib/wishlist-actions";
import { routes } from "@/lib/format";

/**
 * Heart button on the product page.
 *
 * Guests are sent to sign in and brought back (Magento wishlists need an account).
 * For customers the heart fills immediately ("optimistic"), then the
 * toggleWishlist Server Action saves it in Magento; on failure it flips back.
 */
export default function WishlistButton({
  sku,
  productName,
  signedIn,
  initialSaved,
  disabled = false,
}: {
  sku: string;
  productName: string;
  signedIn: boolean;
  initialSaved: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => setSaved(initialSaved), [initialSaved]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 3000);
    return () => clearTimeout(t);
  }, [note]);

  function handleClick() {
    if (!signedIn) {
      router.push(`${routes.login}?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const res = await toggleWishlist(sku);
      if (res.ok) {
        setSaved(res.inWishlist);
        setNote({ text: res.inWishlist ? "Saved to your wishlist" : "Removed from your wishlist" });
      } else if (res.needsLogin) {
        router.push(`${routes.login}?redirect=${encodeURIComponent(pathname)}`);
      } else {
        setSaved(!next);
        setNote({ text: res.message, error: true });
      }
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || pending}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
        title={saved ? "Saved to wishlist" : "Save to wishlist"}
        className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors disabled:cursor-wait ${
          saved
            ? "border-red-200 bg-red-50 text-red-600"
            : "border-stone-300 text-stone-700 hover:border-stone-900 hover:text-stone-900"
        }`}
      >
        <HeartIcon filled={saved} />
      </button>
      <p
        aria-live="polite"
        className={`absolute right-0 top-full z-10 mt-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium shadow-md transition-opacity ${
          note ? "opacity-100" : "pointer-events-none opacity-0"
        } ${note?.error ? "bg-red-600 text-white" : "bg-stone-900 text-white"}`}
      >
        {note?.text}
      </p>
    </div>
  );
}

export function HeartIcon({ filled = false, size = 22 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" />
    </svg>
  );
}
