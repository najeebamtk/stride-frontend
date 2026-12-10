import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomerOrder } from "@/lib/customer";
import { formatOrderDate, formatPrice, isRealImage, routes } from "@/lib/format";
import type { CustomerOrderFull, OrderAddress, OrderDetailLine } from "@/lib/types";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";

export const metadata: Metadata = { title: "Order details" };

/*
 * Order detail page — like Magento's sales/order/view/order_id/12.
 *
 * URL: /account/orders/000000012
 *      [number] = the order's increment ID (what the customer sees), not the entity ID.
 *
 * Reads `params` and the customer cookie (runtime data), so everything
 * below the breadcrumb streams in behind <Suspense>.
 */
export default function OrderDetailPage(props: { params: Promise<{ number: string }> }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
        <Link href={routes.account} className="hover:text-stone-900">
          My account
        </Link>
        <span className="mx-2 text-stone-300">/</span>
        <Link href={routes.orders} className="hover:text-stone-900">
          My orders
        </Link>
        <span className="mx-2 text-stone-300">/</span>
        <span className="text-stone-900">Order details</span>
      </nav>

      <Suspense fallback={<OrderSkeleton />}>
        <OrderContent paramsPromise={props.params} />
      </Suspense>
    </div>
  );
}

async function OrderContent({ paramsPromise }: { paramsPromise: Promise<{ number: string }> }) {
  const { number: rawNumber } = await paramsPromise;
  const number = decodeURIComponent(rawNumber);

  const result = await getCustomerOrder(number);
  if (!result.signedIn) redirect(`${routes.login}?redirect=${encodeURIComponent(routes.order(number))}`);
  if (!result.order) notFound();

  const order = result.order;
  const itemCount = order.items.reduce((sum, line) => sum + line.quantity_ordered, 0);

  return (
    <>
      {/* Heading: order number, date, status */}
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Order #{order.number}</h1>
          <p className="mt-1 text-sm text-stone-500">
            Placed on {formatOrderDate(order.order_date, { time: true })} · {itemCount}{" "}
            {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <OrderStatusBadge status={order.status} className="mt-1 text-sm" />
      </div>

      {/* Items */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-stone-200">
        <h2 className="border-b border-stone-200 bg-stone-50 px-5 py-3 text-sm font-semibold">Items ordered</h2>
        <ul className="divide-y divide-stone-100 px-5">
          {order.items.map((line) => (
            <li key={line.id}>
              <OrderItemRow line={line} />
            </li>
          ))}
        </ul>
        <OrderTotals order={order} />
      </section>

      {/* Addresses, shipping and payment — like the "Order Information" block in Magento */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <InfoCard title="Shipping address">
          <AddressLines address={order.shipping_address} />
        </InfoCard>
        <InfoCard title="Shipping method">
          <p>{order.shipping_method || "—"}</p>
        </InfoCard>
        <InfoCard title="Billing address">
          <AddressLines address={order.billing_address} />
        </InfoCard>
        <InfoCard title="Payment method">
          {order.payment_methods?.length ? (
            order.payment_methods.map((method) => <p key={method.type}>{method.name}</p>)
          ) : (
            <p>—</p>
          )}
        </InfoCard>
      </div>

      <div className="mt-8">
        <Link href={routes.orders} className="text-sm font-semibold underline underline-offset-2">
          ← Back to my orders
        </Link>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function OrderItemRow({ line }: { line: OrderDetailLine }) {
  const image = line.product?.small_image;
  const shipped = line.quantity_shipped ?? 0;
  const canceled = line.quantity_canceled ?? 0;
  const refunded = line.quantity_refunded ?? 0;

  const name = line.product_url_key ? (
    <Link href={routes.product(line.product_url_key)} className="hover:underline">
      {line.product_name}
    </Link>
  ) : (
    line.product_name
  );

  return (
    <div className="flex gap-4 py-4">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
        {isRealImage(image?.url) && (
          <Image src={image.url} alt={image.label || line.product_name} fill sizes="80px" className="object-cover" />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row">
        <div className="min-w-0 text-sm">
          <p className="font-medium text-stone-900">{name}</p>
          {/* Size / colour the customer picked — the most important detail for shoes */}
          {line.selected_options && line.selected_options.length > 0 && (
            <p className="mt-0.5 text-stone-600">
              {line.selected_options.map((opt) => `${opt.label}: ${opt.value}`).join(" · ")}
            </p>
          )}
          <p className="mt-0.5 text-xs text-stone-500">SKU {line.product_sku}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-stone-500">
            <span>Ordered {line.quantity_ordered}</span>
            {shipped > 0 && <span className="text-blue-700">Shipped {shipped}</span>}
            {canceled > 0 && <span className="text-red-700">Cancelled {canceled}</span>}
            {refunded > 0 && <span className="text-red-700">Refunded {refunded}</span>}
          </p>
        </div>

        <div className="shrink-0 text-sm sm:text-right">
          <p className="font-medium text-stone-900">
            {formatPrice({
              value: line.product_sale_price.value * line.quantity_ordered,
              currency: line.product_sale_price.currency,
            })}
          </p>
          {line.quantity_ordered > 1 && (
            <p className="text-xs text-stone-500">{formatPrice(line.product_sale_price)} each</p>
          )}
        </div>
      </div>
    </div>
  );
}

function OrderTotals({ order }: { order: CustomerOrderFull }) {
  const { total } = order;
  const coupon = order.applied_coupons?.[0]?.code;

  return (
    <dl className="space-y-1.5 border-t border-stone-200 bg-stone-50 px-5 py-4 text-sm">
      <Row label="Subtotal" value={formatPrice(total.subtotal)} />
      {total.discounts?.map((discount, i) => (
        <Row
          key={`${discount.label}-${i}`}
          label={`Discount${discount.label ? ` (${discount.label})` : coupon ? ` (${coupon})` : ""}`}
          // Magento sends discount amounts as positive numbers.
          value={`−${formatPrice({ ...discount.amount, value: Math.abs(discount.amount.value) })}`}
          className="text-emerald-700"
        />
      ))}
      <Row label="Shipping" value={formatPrice(total.total_shipping)} />
      {total.total_tax.value > 0 && <Row label="Tax" value={formatPrice(total.total_tax)} />}
      <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-semibold text-stone-900">
        <dt>Grand total</dt>
        <dd>{formatPrice(total.grand_total)}</dd>
      </div>
    </dl>
  );
}

function Row({ label, value, className = "text-stone-600" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between gap-4 ${className}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200 p-5">
      <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
      <div className="mt-2 text-sm leading-relaxed text-stone-700">{children}</div>
    </section>
  );
}

function AddressLines({ address }: { address: OrderAddress | null }) {
  if (!address) return <p>—</p>;
  const cityLine = [address.city, address.region, address.postcode].filter(Boolean).join(", ");
  const country = address.country_code ? countryName(address.country_code) : null;

  return (
    <address className="not-italic">
      <p className="font-medium text-stone-900">
        {address.firstname} {address.lastname}
      </p>
      {address.company && <p>{address.company}</p>}
      {address.street.filter(Boolean).map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {cityLine && <p>{cityLine}</p>}
      {country && <p>{country}</p>}
      {address.telephone && <p className="mt-1 text-stone-500">Tel: {address.telephone}</p>}
    </address>
  );
}

/** "IN" → "India". Falls back to the code if the browser/Node doesn't know it. */
function countryName(code: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function OrderSkeleton() {
  return (
    <div>
      <div className="mt-2 h-8 w-56 animate-pulse rounded bg-stone-200" />
      <div className="mt-2 h-4 w-40 animate-pulse rounded bg-stone-100" />
      <div className="mt-8 h-64 animate-pulse rounded-2xl bg-stone-100" />
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-stone-100" />
        ))}
      </div>
    </div>
  );
}
