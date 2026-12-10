import Link from "next/link";
import CopyCodeButton from "@/components/account/CopyCodeButton";
import GiftCardStatusBadge from "@/components/gift/GiftCardStatusBadge";
import GiftIcon from "@/components/ui/GiftIcon";
import { getCustomerGiftCards } from "@/lib/gift-data";
import { formatDay, formatPrice, routes } from "@/lib/format";
import type { GiftCard } from "@/lib/types";

/**
 * "My gift cards" on /account: every gift card this customer has bought, with its code,
 * balance and whether it was emailed. Handy when the recipient lost the email.
 * Reads cookies, so it sits inside <Suspense> on the account page.
 */
export default async function GiftCardsCard() {
  const cards = await getCustomerGiftCards();
  if (cards === null) return null;

  return (
    <section id="gift-cards" className="mt-6 scroll-mt-24 rounded-2xl border border-stone-200 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <GiftIcon className="h-4 w-4" /> My gift cards
        </h2>
        <Link href={routes.giftCards} className="text-sm font-semibold underline underline-offset-2">
          Send a gift card →
        </Link>
      </div>

      {cards.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">
          Gift cards you buy show up here, with their codes and balances.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-100">
          {cards.map((card) => (
            <GiftCardRow key={card.code} card={card} />
          ))}
        </ul>
      )}
    </section>
  );
}

function GiftCardRow({ card }: { card: GiftCard }) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold tracking-wide">{card.code}</span>
          <GiftCardStatusBadge status={card.status} />
        </div>
        <p className="mt-1 text-sm text-stone-600">
          For {card.recipient_name || "—"}
          {card.recipient_email && <span className="text-stone-400"> · {card.recipient_email}</span>}
        </p>
        <p className="text-xs text-stone-500">
          {card.order_number && <>Order #{card.order_number} · </>}
          {card.email_sent ? "Emailed" : "Not emailed yet"}
          {card.expires_at && <> · valid until {formatDay(card.expires_at)}</>}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-4 sm:text-right">
        <div>
          <p className="font-semibold">{formatPrice(card.balance)}</p>
          <p className="text-xs text-stone-500">of {formatPrice(card.initial_balance)}</p>
        </div>
        <CopyCodeButton code={card.code} />
      </div>
    </li>
  );
}

export function GiftCardsSkeleton() {
  return <div className="mt-6 h-32 animate-pulse rounded-2xl bg-stone-100" />;
}
