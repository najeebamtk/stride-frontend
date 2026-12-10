import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCustomerOrders } from "@/lib/customer";
import { formatOrderDate, formatPrice, routes } from "@/lib/format";
import type { CustomerOrderDetail } from "@/lib/types";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";

export const metadata: Metadata = { title: "My orders" };

/**
 * /account/orders — every order the customer has placed, newest first.
 * Like Magento's sales/order/history page. Guests are sent to sign in.
 */
export default function OrdersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
        <Link href={routes.account} className="hover:text-stone-900">
          My account
        </Link>
        <span className="mx-2 text-stone-300">/</span>
        <span className="text-stone-900">My orders</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">My orders</h1>

      {/* Reads cookies (who is signed in), so it streams in behind Suspense. */}
      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersList />
      </Suspense>
    </div>
  );
}

async function OrdersList() {
  const orders = await getCustomerOrders();
  if (!orders) redirect(`${routes.login}?redirect=${routes.orders}`);

  if (orders.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-stone-300 px-6 py-16 text-center">
        <p className="font-semibold text-stone-900">No orders yet</p>
        <p className="mt-1 text-sm text-stone-500">When you place an order, it will show up here.</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-stone-700"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-1 text-sm text-stone-500">
        {orders.length} {orders.length === 1 ? "order" : "orders"}
      </p>
      <ul className="mt-8 space-y-5">
        {orders.map((order) => (
          <li key={order.number}>
            <OrderCard order={order} />
          </li>
        ))}
      </ul>
    </>
  );
}

function OrderCard({ order }: { order: CustomerOrderDetail }) {
  const itemCount = order.items.reduce((sum, line) => sum + line.quantity_ordered, 0);

  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200">
      {/* Order header: number, date, status, total */}
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-stone-200 bg-stone-50 px-5 py-4 text-sm">
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Order</p>
          <Link href={routes.order(order.number)} className="font-semibold text-stone-900 hover:underline">
            #{order.number}
          </Link>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Placed on</p>
          <p className="text-stone-900">{formatOrderDate(order.order_date)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-stone-500">Total</p>
          <p className="font-semibold text-stone-900">{formatPrice(order.total.grand_total)}</p>
        </div>
        <OrderStatusBadge status={order.status} className="ml-auto" />
      </header>

      {/* Order lines */}
      <ul className="divide-y divide-stone-100 px-5">
        {order.items.map((line) => (
          <li key={line.id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium text-stone-900">{line.product_name}</p>
              <p className="text-xs text-stone-500">
                {line.selected_options?.map((opt) => `${opt.label}: ${opt.value} · `).join("")}
                SKU {line.product_sku} · Qty {line.quantity_ordered}
              </p>
            </div>
            <p className="shrink-0 text-stone-900">
              {formatPrice({
                value: line.product_sale_price.value * line.quantity_ordered,
                currency: line.product_sale_price.currency,
              })}
            </p>
          </li>
        ))}
      </ul>

      {/* Totals + link to the full order */}
      <footer className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 border-t border-stone-100 px-5 py-3 text-sm text-stone-600">
        <Link
          href={routes.order(order.number)}
          className="mr-auto font-semibold text-stone-900 underline underline-offset-2"
        >
          View order details →
        </Link>
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
        <span>Subtotal {formatPrice(order.total.subtotal)}</span>
        <span>Shipping {formatPrice(order.total.total_shipping)}</span>
      </footer>
    </article>
  );
}

function OrdersSkeleton() {
  return (
    <div className="mt-8 space-y-5">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-stone-100" />
      ))}
    </div>
  );
}
