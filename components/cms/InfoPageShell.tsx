import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { INFO_NAV, INFO_PAGE_IMAGES } from "@/lib/info-pages";
import type { CmsHeading } from "@/lib/cms-html";

/**
 * Layout shared by the customer-information pages (About, FAQ, policies, Contact):
 *
 *   ┌──────────────── header band: breadcrumb, title, intro ────────────────┐
 *   │ side menu │ page content (Magento CMS HTML)           │ On this page  │
 *   └───────────┴───────────────────────────────────────────┴───────────────┘
 *              "Still have a question?" band (not on Contact)
 *
 * On phones the side menu becomes a row of pills under the header,
 * and "On this page" is hidden (the page is a single column anyway).
 */
export default function InfoPageShell({
  identifier,
  title,
  lead,
  updated,
  headings = [],
  children,
}: {
  /** URL key of the page ("faq"), used for the active menu item and header photo. */
  identifier: string;
  title: string;
  /** Intro paragraph HTML from the CMS page. */
  lead?: string | null;
  updated?: string | null;
  headings?: CmsHeading[];
  children: ReactNode;
}) {
  const href = `/${identifier}`;
  const image = INFO_PAGE_IMAGES[identifier];
  const showToc = headings.length >= 3;

  return (
    <div>
      {/* Header band */}
      <header className="border-b border-stone-200 bg-stone-50">
        <div
          className={`mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:px-8 lg:py-16 ${
            image ? "lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-center" : ""
          }`}
        >
          <div className="max-w-3xl">
            <nav aria-label="Breadcrumb" className="text-sm text-stone-500">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-stone-900">
                    Home
                  </Link>
                </li>
                <li aria-hidden className="text-stone-300">
                  /
                </li>
                <li aria-current="page" className="text-stone-700">
                  {title}
                </li>
              </ol>
            </nav>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-balance text-stone-900 sm:text-5xl">
              {title}
            </h1>
            {lead && (
              <p
                className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-600 text-pretty [&_a]:font-medium [&_a]:text-stone-900 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-accent"
                dangerouslySetInnerHTML={{ __html: lead }}
              />
            )}
            {updated && <p className="mt-5 text-sm text-stone-500">Last updated {updated}</p>}
          </div>

          {image && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-stone-200">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                preload
                sizes="(min-width: 1024px) 28rem, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </header>

      {/* Phones: page menu as a scrollable row of pills */}
      <nav aria-label="Help and information" className="border-b border-stone-200 lg:hidden">
        <ul className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          {INFO_NAV.flatMap((group) => group.links).map((link) => {
            const active = link.href === href;
            return (
              <li key={link.href} className="shrink-0">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-full px-4 py-2 text-sm transition-colors ${
                    active
                      ? "bg-stone-900 font-medium text-white"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={`mx-auto grid max-w-7xl gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-8 lg:py-16 ${
          showToc ? "xl:grid-cols-[13rem_minmax(0,1fr)_13rem]" : ""
        }`}
      >
        {/* Desktop: side menu */}
        <nav aria-label="Help and information" className="hidden lg:block">
          <div className="sticky top-28 space-y-8">
            {INFO_NAV.map((group) => (
              <div key={group.title}>
                <p className="text-sm font-semibold text-stone-900">{group.title}</p>
                <ul className="mt-3 space-y-1 border-l border-stone-200">
                  {group.links.map((link) => {
                    const active = link.href === href;
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          aria-current={active ? "page" : undefined}
                          className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors ${
                            active
                              ? "border-stone-900 font-medium text-stone-900"
                              : "border-transparent text-stone-500 hover:border-stone-400 hover:text-stone-900"
                          }`}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0">{children}</div>

        {showToc && (
          <nav aria-label="On this page" className="hidden xl:block">
            <div className="sticky top-28">
              <p className="text-sm font-semibold text-stone-900">On this page</p>
              <ul className="mt-3 space-y-2 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-stone-500 transition-colors hover:text-stone-900">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </div>

      {identifier !== "contact-us" && <HelpBand onFaq={identifier === "faq"} />}
    </div>
  );
}

/** Closing band: a clear next step for anyone who didn't find their answer. */
function HelpBand({ onFaq }: { onFaq: boolean }) {
  return (
    <section aria-labelledby="help-band-heading" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 rounded-3xl bg-stone-900 px-6 py-10 text-white sm:px-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="help-band-heading" className="text-2xl font-bold tracking-tight">
            Still have a question?
          </h2>
          <p className="mt-2 max-w-md text-stone-300">
            Ask us about sizing, an order or a return. A real person reads every message.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/contact-us"
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-200"
          >
            Contact us
          </Link>
          {!onFaq && (
            <Link
              href="/faq"
              className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white"
            >
              Read the FAQ
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
