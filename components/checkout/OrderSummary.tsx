import Image from "next/image";
import CouponForm from "@/components/cart/CouponForm";
import GiftCardArt from "@/components/gift/GiftCardArt";
import GiftCardForm from "./GiftCardForm";
import { formatPrice, isRealImage } from "@/lib/format";
import type { CheckoutCart } from "@/lib/types";

/**
 * Right-hand order summary. Every number here is calculated by Magento
 * (subtotal, coupon discount, shipping, tax, gift wrapping, gift card, grand total),
 * so it always matches what the order will actually charge.
 */
export default function OrderSummary({ cart }: { cart: CheckoutCart }) {
  const shipping = cart.shipping_addresses[0]?.selected_shipping_method;
  const { subtotal_excluding_tax, grand_total, discounts, applied_taxes } = cart.prices;
  const gift = cart.codilar_gift_options;
  const wrapAmount = gift?.gift_wrap_amount;
  const giftCard = gift?.gift_card;

  return (
    <aside className="h-fit rounded-2xl bg-stone-50 p-6 lg:sticky lg:top-24">
      <h2 className="text-lg font-semibold">Order summary</h2>

      <ul className="mt-4 space-y-4">
        {cart.items.map((item) => {
          const image = item.product.small_image?.url;
          return (
            <li key={item.uid} className="flex gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-stone-200">
                {item.gift_card ? (
                  <GiftCardArt size="thumb" amount={formatPrice(item.prices.price)} />
                ) : (
                  isRealImage(image) && <Image src={image} alt={item.product.name} fill sizes="56px" className="object-cover" />
                )}
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-700 px-1 text-[10px] font-bold text-white">
                  {item.quantity}
                </span>
              </div>
              <div className="flex flex-1 justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium">{item.product.name}</p>
                  {item.configurable_options?.map((o) => (
                    <p key={o.option_label} className="text-xs text-stone-500">
                      {o.option_label}: {o.value_label}
                    </p>
                  ))}
                  {item.gift_card && (
                    <p className="text-xs text-stone-500">
                      For {item.gift_card.recipient_name} · by email
                    </p>
                  )}
                </div>
                <p className="font-medium">{formatPrice(item.prices.row_total)}</p>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Coupon: same box as the bag page. Applying it calls refresh(), so the
          totals below are re-calculated by Magento straight away. */}
      <div className="mt-2 border-t border-stone-200">
        <CouponForm appliedCode={cart.applied_coupons?.[0]?.code} />
        {(giftCard || gift?.gift_card_available) && <GiftCardForm applied={giftCard ?? null} />}
      </div>

      <dl className="mt-2 space-y-3 border-t border-stone-200 pt-4 text-sm">
        <Row label="Subtotal" value={subtotal_excluding_tax ? formatPrice(subtotal_excluding_tax) : "—"} />
        {discounts?.map((d) => (
          <Row key={d.label} label={d.label} value={`−${formatPrice(d.amount)}`} className="text-emerald-700" />
        ))}
        {!cart.is_virtual && (
          <Row
            label={shipping ? `Shipping (${shipping.carrier_title})` : "Shipping"}
            value={shipping ? (shipping.amount.value === 0 ? "Free" : formatPrice(shipping.amount)) : "Next step"}
            muted={!shipping}
          />
        )}
        {wrapAmount && wrapAmount.value > 0 && <Row label={gift?.gift_wrap_label ?? "Gift wrapping"} value={formatPrice(wrapAmount)} />}
        {applied_taxes?.map((t) => (
          <Row key={t.label} label={t.label} value={formatPrice(t.amount)} />
        ))}
        {giftCard && giftCard.applied_amount.value > 0 && (
          <Row label="Gift card" value={`−${formatPrice(giftCard.applied_amount)}`} className="text-emerald-700" />
        )}
        <div className="flex justify-between border-t border-stone-200 pt-3 text-base">
          <dt className="font-semibold">Total</dt>
          <dd className="font-bold">{grand_total ? formatPrice(grand_total) : "—"}</dd>
        </div>
      </dl>
    </aside>
  );
}

function Row({ label, value, muted, className = "" }: { label: string; value: string; muted?: boolean; className?: string }) {
  return (
    <div className={`flex justify-between ${className}`}>
      <dt className={className ? "" : "text-stone-600"}>{label}</dt>
      <dd className={muted ? "text-stone-400" : "font-medium"}>{value}</dd>
    </div>
  );
}
