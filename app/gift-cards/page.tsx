import Link from "next/link";
import type { Metadata } from "next";
import GiftCardBuilder from "@/components/gift/GiftCardBuilder";
import GiftCardBalanceChecker from "@/components/gift/GiftCardBalanceChecker";
import SectionHeading from "@/components/home/SectionHeading";
import GiftIcon from "@/components/ui/GiftIcon";
import { getGiftCardSettings } from "@/lib/gift-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Send a Stride gift card by email. Choose an amount, add a personal message, and let them pick the shoes.",
};

/**
 * /gift-cards: buy a gift card, and check a card's balance.
 *
 * The amounts, limits and product come from Magento (codilarGiftCardSettings, cached for an hour),
 * so changing them in Stores > Configuration > Codilar > Gifting needs no code change.
 * No cookies are read here, so the page itself can be served from the cache.
 */
export default async function GiftCardsPage() {
  const settings = await getGiftCardSettings();

  if (!settings) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-stone-100 text-stone-500">
          <GiftIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Gift cards aren&apos;t available right now</h1>
        <p className="mt-2 text-stone-500">Please check back soon.</p>
        <Link href="/" className="mt-8 inline-block rounded-full bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-stone-700">
          Continue shopping
        </Link>
      </div>
    );
  }

  const validity =
    settings.lifetime_days > 0
      ? settings.lifetime_days % 365 === 0
        ? `${settings.lifetime_days / 365} year${settings.lifetime_days === 365 ? "" : "s"}`
        : `${settings.lifetime_days} days`
      : null;

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
          <Link href="/" className="hover:text-stone-900">
            Home
          </Link>
          <span className="mx-2 text-stone-300">/</span>
          <span className="text-stone-900">Gift cards</span>
        </nav>
        <div className="mt-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Gift cards</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">Give them the next great step</h1>
          <p className="mt-4 text-lg text-stone-500">
            Not sure of their size or style? A Stride gift card lands in their inbox with your message, and they
            choose the shoes.
          </p>
        </div>

        <div className="mt-10">
          <GiftCardBuilder settings={settings} />
        </div>
      </section>

      <section className="bg-stone-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading eyebrow="How it works" title="Simple to send, easy to spend" />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Choose an amount",
                text: "Pick a ready-made amount or enter your own, then add their name and a personal message.",
              },
              {
                title: "We email it to them",
                text:
                  "They get a code by email as soon as your order is confirmed. You can see it in My account too.",
              },
              {
                title: "They pick the shoes",
                text: `They enter the code at checkout. Anything they don't spend stays on the card${
                  validity ? ` for up to ${validity}` : ""
                }.`,
              },
            ].map((step, i) => (
              <li key={step.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-900 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-stone-500">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="balance" className="scroll-mt-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <SectionHeading
              eyebrow="Already have one?"
              title="Check your balance"
              description="Enter the code from your gift card email to see what's left and when it expires."
            />
            <ul className="mt-6 space-y-2 text-sm text-stone-600">
              <li>· Use your card at checkout, in the &ldquo;Have a gift card?&rdquo; box.</li>
              <li>· If it doesn&apos;t cover the whole order, pay the rest as usual.</li>
              <li>· Gift cards can&apos;t be used to buy other gift cards.</li>
              {validity && <li>· Cards are valid for {validity} from the day they&apos;re sent.</li>}
            </ul>
          </div>
          <GiftCardBalanceChecker />
        </div>
      </section>
    </>
  );
}
