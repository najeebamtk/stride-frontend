import type { Metadata } from "next";
import type { ReactNode } from "react";
import CmsContent from "@/components/cms/CmsContent";
import ContactForm from "@/components/cms/ContactForm";
import InfoPageShell from "@/components/cms/InfoPageShell";
import { getCmsPage } from "@/lib/cms";
import { extractContactDetails, parseCmsHtml } from "@/lib/cms-html";

/*
 * Contact Us: the intro and the contact details (email, phone, hours, address)
 * come from the "contact-us" CMS page, editable in admin → Content → Pages.
 * Each "<li><strong>Email:</strong> …</li>" line there becomes a row in the
 * details panel. The form sends the message through Magento's contactUs
 * mutation (lib/contact-actions.ts).
 *
 * This is a fixed route, so it takes priority over app/[page] for /contact-us.
 */

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getCmsPage("contact-us");
  return {
    title: cms?.meta_title || "Contact Us",
    description: cms?.meta_description || "Get in touch about sizing, orders, delivery or returns.",
  };
}

export default async function ContactPage() {
  const cms = await getCmsPage("contact-us");
  const parsed = parseCmsHtml(cms?.content ?? "");
  const { details, html } = extractContactDetails(parsed.html);

  return (
    <InfoPageShell
      identifier="contact-us"
      title={cms?.content_heading || cms?.title || "Contact Us"}
      lead={parsed.lead}
    >
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:gap-12">
        <div>
          {details.length > 0 && (
            <dl className="divide-y divide-stone-200 rounded-3xl border border-stone-200">
              {details.map((detail) => (
                <div key={detail.label} className="flex gap-4 p-5 sm:p-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700">
                    {iconFor(detail.label)}
                  </span>
                  <div className="min-w-0">
                    <dt className="text-sm text-stone-500">{detail.label}</dt>
                    <dd
                      className="mt-0.5 break-words font-medium text-stone-900 [&_a]:underline-offset-4 [&_a:hover]:text-accent [&_a:hover]:underline"
                      dangerouslySetInnerHTML={{ __html: detail.html }}
                    />
                  </div>
                </div>
              ))}
            </dl>
          )}
          {html && (
            <div className="mt-8">
              <CmsContent html={html} />
            </div>
          )}
        </div>

        <section
          aria-labelledby="contact-form-heading"
          className="rounded-3xl bg-stone-50 p-6 ring-1 ring-stone-200 sm:p-8"
        >
          <h2 id="contact-form-heading" className="text-xl font-bold tracking-tight text-stone-900">
            Send us a message
          </h2>
          <p className="mt-1 text-sm text-stone-500">We&apos;ll reply to the email address you give us.</p>
          <div className="mt-6">
            <ContactForm />
          </div>
        </section>
      </div>
    </InfoPageShell>
  );
}

/** A matching icon for each contact detail, picked by its label. */
function iconFor(label: string): ReactNode {
  const l = label.toLowerCase();
  const path = /mail/.test(l)
    ? "M4 6h16v12H4zM4 7l8 6 8-6"
    : /phone|call|whatsapp/.test(l)
      ? "M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z"
      : /hour|time|open/.test(l)
        ? "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2"
        : /address|visit|store|location/.test(l)
          ? "M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12ZM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
          : "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5M12 8h.01";
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
