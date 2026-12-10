"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { OPEN_MINI_CART_EVENT } from "@/lib/cart-events";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import type { Cart } from "@/lib/types";
import GiftCardArt from "@/components/gift/GiftCardArt";
import CartItemControls from "./CartItemControls";
import CartLinkView from "./CartLinkView";

/**
 * Header bag icon + slide-out mini-cart (like Luma's minicart dropdown).
 *
 * FRONTEND: this is a Client Component: it opens/closes, listens for the
 * "open mini-cart" event, and closes on Esc or when you navigate.
 *
 * BACKEND: it doesn't fetch anything itself. The header (a Server Component)
 * loads the cart from Magento and passes it in as `cart`. When an add / update /
 * remove Server Action calls refresh(), the header re-renders on the server and
 * this component simply receives the new `cart` prop.
 */
export default function MiniCart({ cart }: { cart: Cart | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const count = cart?.total_quantity ?? 0;

  // Open when any add-to-cart button signals success.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_MINI_CART_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_MINI_CART_EVENT, onOpen);
  }, []);

  // Close whenever the page changes (e.g. after clicking "View bag").
  useEffect(() => setOpen(false), [pathname]);

  // While open: Esc closes, focus moves into the panel, page behind doesn't scroll.
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  // On the cart and checkout pages the drawer would just repeat the page → plain link.
  if (pathname === routes.cart || pathname.startsWith(routes.checkout)) {
    return <CartLinkView count={count} />;
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.prices.subtotal_excluding_tax;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count > 0 ? `Open bag, ${count} item${count === 1 ? "" : "s"}` : "Open bag"}
        aria-expanded={open}
        className="relative rounded-full p-2 text-stone-500 hover:text-stone-900"
      >
        <BagIcon />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[90] bg-black/40 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Drawer */}
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        tabIndex={-1}
        inert={!open}
        className={`fixed right-0 top-0 z-[95] flex h-dvh w-full max-w-md flex-col bg-white shadow-2xl outline-none transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h2 className="text-lg font-semibold">
            Your bag {count > 0 && <span className="text-stone-400">({count})</span>}
          </h2>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close bag" className="rounded-full p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-medium">Your bag is empty.</p>
            <button type="button" onClick={() => setOpen(false)} className="mt-4 text-sm font-semibold underline underline-offset-2">
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-stone-100 overflow-y-auto px-6">
              {items.map((item) => {
                const image = item.product.small_image?.url;
                // Gift cards link to the gift card page (they have no product page) and show the card art.
                const href = item.gift_card ? routes.giftCards : routes.product(item.product.url_key);
                return (
                  <li key={item.uid} className="flex gap-4 py-5">
                    <Link href={href} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      {item.gift_card ? (
                        <GiftCardArt size="thumb" amount={formatPrice(item.prices.price)} />
                      ) : isRealImage(image) ? (
                        <Image src={image} alt={item.product.name} fill sizes="80px" className="object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-[10px] text-stone-400">No image</span>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col gap-2">
                      <div className="flex justify-between gap-3">
                        <Link href={href} className="text-sm font-medium hover:text-accent">
                          {item.product.name}
                        </Link>
                        <p className="text-sm font-semibold">{formatPrice(item.prices.row_total)}</p>
                      </div>
                      {item.configurable_options?.map((opt) => (
                        <p key={opt.option_label} className="text-xs text-stone-500">
                          {opt.option_label}: {opt.value_label}
                        </p>
                      ))}
                      {item.gift_card && (
                        <p className="text-xs text-stone-500">For {item.gift_card.recipient_name} · by email</p>
                      )}
                      <CartItemControls uid={item.uid} quantity={item.quantity} productName={item.product.name} />
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-stone-200 px-6 py-5">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Subtotal</span>
                <span className="font-semibold">{subtotal ? formatPrice(subtotal) : "—"}</span>
              </div>
              <p className="mt-1 text-xs text-stone-500">Shipping is calculated at checkout. Have a coupon code? Add it at checkout.</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link href={routes.cart} className="rounded-full border border-stone-300 px-4 py-3 text-center text-sm font-semibold hover:border-stone-900">
                  View bag
                </Link>
                <Link href={routes.checkout} className="rounded-full bg-stone-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-stone-700">
                  Checkout
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function BagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
    </svg>
  );
}
