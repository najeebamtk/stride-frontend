import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import CartItemControls from "@/components/cart/CartItemControls";
import CouponForm from "@/components/cart/CouponForm";
import GiftCardArt from "@/components/gift/GiftCardArt";
import GiftIcon from "@/components/ui/GiftIcon";
import { WELCOME_OFFER } from "@/lib/coupons";
import { getCart } from "@/lib/cart-data";
import { getLoyaltyReward, isSignedIn } from "@/lib/customer";
import { formatPrice, isRealImage, routes } from "@/lib/format";
import type { Cart, CartItem, LoyaltyReward } from "@/lib/types";

export const metadata: Metadata = { title: "Your bag" };

/**
 * Cart page — /cart
 *
 * The page shell (heading) is static. Everything that depends on the
 * shopper's cookies is inside <Suspense>, as Cache Components requires.
 */
export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your bag</h1>
      <Suspense fallback={<CartSkeleton />}>
        <CartContent />
      </Suspense>
    </div>
  );
}

async function CartContent() {
  const [cart, signedIn, reward] = await Promise.all([getCart(), isSignedIn(), getLoyaltyReward()]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-stone-300 px-6 py-16 text-center">
        <p className="text-lg font-medium">Your bag is empty.</p>
        <p className="mt-2 text-sm text-stone-500">Find something you love and it will show up here.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
            Start shopping
          </Link>
          {!signedIn && (
            <Link href={`${routes.login}?redirect=${routes.cart}`} className="rounded-full border border-stone-300 px-6 py-3 text-sm font-semibold hover:border-stone-900">
              Sign in to see your saved bag
            </Link>
          )}
        </div>
      </div>
    );
  }

  // grid-cols-1 = one column that may shrink to the screen (minmax(0, 1fr)).
  // Without it the column grew to its widest row and the page scrolled sideways on phones.
  return (
    <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_340px]">
      <ul className="divide-y divide-stone-200 border-y border-stone-200">
        {cart.items.map((item) => (
          <CartLine key={item.uid} item={item} />
        ))}
      </ul>
      <CartSummary cart={cart} signedIn={signedIn} reward={reward} />
    </div>
  );
}

function CartLine({ item }: { item: CartItem }) {
  if (item.gift_card) return <GiftCardLine item={item} />;
  const href = routes.product(item.product.url_key);
  const image = item.product.small_image?.url;

  return (
    <li className="flex gap-4 py-6 sm:gap-6">
      <Link href={href} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-32 sm:w-28">
        {isRealImage(image) ? (
          <Image src={image} alt={item.product.name} fill sizes="112px" className="object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-stone-400">No image</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row">
        <div>
          <Link href={href} className="font-medium hover:text-accent">
            {item.product.name}
          </Link>
          <p className="mt-1 text-xs text-stone-500">SKU: {item.product.sku}</p>
          {item.configurable_options?.map((opt) => (
            <p key={opt.option_label} className="text-xs text-stone-500">
              {opt.option_label}: {opt.value_label}
            </p>
          ))}
          <p className="mt-1 text-sm text-stone-600">{formatPrice(item.prices.price)} each</p>
          <div className="mt-3">
            <CartItemControls uid={item.uid} quantity={item.quantity} productName={item.product.name} />
          </div>
        </div>
        <p className="font-semibold sm:text-right">{formatPrice(item.prices.row_total)}</p>
      </div>
    </li>
  );
}

/** A gift card in the bag: card art, who it's for and the message, instead of size/colour. */
function GiftCardLine({ item }: { item: CartItem }) {
  const card = item.gift_card!;
  return (
    <li className="flex gap-4 py-6 sm:gap-6">
      <Link href={routes.giftCards} className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-28">
        <GiftCardArt size="thumb" amount={formatPrice(item.prices.price)} />
      </Link>
      <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row">
        <div className="min-w-0">
          <Link href={routes.giftCards} className="font-medium hover:text-accent">
            {item.product.name}
          </Link>
          <p className="mt-1 text-sm text-stone-600">
            For <span className="font-medium text-stone-900">{card.recipient_name}</span>
            <span className="text-stone-500"> · {card.recipient_email}</span>
          </p>
          <p className="text-xs text-stone-500">From {card.sender_name} · delivered by email</p>
          {card.message && <p className="mt-1 line-clamp-2 text-xs italic text-stone-500">&ldquo;{card.message}&rdquo;</p>}
          <div className="mt-3">
            <CartItemControls uid={item.uid} quantity={item.quantity} productName={item.product.name} />
          </div>
        </div>
        <p className="font-semibold sm:text-right">{formatPrice(item.prices.row_total)}</p>
      </div>
    </li>
  );
}

function CartSummary({ cart, signedIn, reward }: { cart: Cart; signedIn: boolean; reward: LoyaltyReward | null }) {
  // Offer the customer's unused loyalty code as a one-click apply.
  const rewardOffer =
    reward?.status === "AVAILABLE" && reward.coupon_code
      ? { code: reward.coupon_code, percent: Math.round(reward.discount_percent) }
      : undefined;

  const { subtotal_excluding_tax, grand_total, discounts } = cart.prices;
  const gift = cart.codilar_gift_options;
  const giftCard = gift?.gift_card;

  return (
    <aside className="h-fit rounded-2xl bg-stone-50 p-6 lg:sticky lg:top-24">
      <h2 className="text-lg font-semibold">Order summary</h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-stone-600">Subtotal ({cart.total_quantity} items)</dt>
          <dd className="font-medium">{subtotal_excluding_tax ? formatPrice(subtotal_excluding_tax) : "—"}</dd>
        </div>
        {discounts?.map((d) => (
          <div key={d.label} className="flex justify-between text-emerald-700">
            <dt>{d.label}</dt>
            <dd>−{formatPrice(d.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between">
          <dt className="text-stone-600">Shipping</dt>
          <dd className="text-stone-500">Calculated at checkout</dd>
        </div>
        {gift?.gift_wrap_amount && gift.gift_wrap_amount.value > 0 && (
          <div className="flex justify-between">
            <dt className="text-stone-600">{gift.gift_wrap_label}</dt>
            <dd className="font-medium">{formatPrice(gift.gift_wrap_amount)}</dd>
          </div>
        )}
        {giftCard && giftCard.applied_amount.value > 0 && (
          <div className="flex justify-between text-emerald-700">
            <dt>Gift card …{giftCard.code.slice(-4)}</dt>
            <dd>−{formatPrice(giftCard.applied_amount)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-stone-200 pt-3 text-base">
          <dt className="font-semibold">Total</dt>
          <dd className="font-bold">{grand_total ? formatPrice(grand_total) : "—"}</dd>
        </div>
      </dl>

      {!signedIn && (
        <div className="mt-5 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm">
          <p className="font-semibold text-stone-900">
            New here? Get {WELCOME_OFFER.percent}% off this order
          </p>
          <p className="mt-1 text-xs text-stone-600">
            <Link href={`${routes.register}?redirect=${routes.cart}`} className="font-semibold text-stone-900 underline underline-offset-2">
              Create an account
            </Link>{" "}
            (or{" "}
            <Link href={`${routes.login}?redirect=${routes.cart}`} className="underline underline-offset-2">
              sign in
            </Link>
            ), then apply code <span className="font-mono font-semibold">{WELCOME_OFFER.code}</span>. Your bag comes with you.
          </p>
        </div>
      )}

      <CouponForm appliedCode={cart.applied_coupons?.[0]?.code} reward={rewardOffer} />

      <Link
        href={routes.checkout}
        className="mt-6 block w-full rounded-full bg-stone-900 px-6 py-3.5 text-center text-sm font-semibold text-white hover:bg-stone-700"
      >
        Proceed to checkout
      </Link>

      <Link
        href={routes.giftCards}
        className="mt-4 flex items-center justify-center gap-2 text-sm text-stone-600 hover:text-stone-900"
      >
        <GiftIcon className="h-4 w-4" />
        Give a Stride gift card
      </Link>

    </aside>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {[1, 2].map((i) => (
          <div key={i} className="flex gap-6">
            <div className="h-32 w-28 animate-pulse rounded-xl bg-stone-100" />
            <div className="flex-1 space-y-3 pt-2">
              <div className="h-4 w-1/2 animate-pulse rounded bg-stone-200" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-stone-100" />
              <div className="h-10 w-32 animate-pulse rounded-full bg-stone-100" />
            </div>
          </div>
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-stone-100" />
    </div>
  );
}
