import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import CmsContent, { CmsContentSkeleton } from "@/components/cms/CmsContent";
import InfoPageShell from "@/components/cms/InfoPageShell";
import { getCmsPage } from "@/lib/cms";
import { parseCmsHtml } from "@/lib/cms-html";

/*
 * Any Magento CMS page, by its URL key: /about-us, /faq, /privacy-policy…
 *
 * [page] is a "dynamic segment": it matches any single-level URL that no other
 * route claims. Fixed routes like /cart, /search or /contact-us always win, so
 * this works like Magento's CMS router, which runs after the catalog routers.
 * A URL key with no enabled CMS page shows the "Page not found" screen.
 *
 * To add a page: admin → Content → Pages → Add New Page, set a URL Key, enable it.
 */

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  "use cache";
  const { page } = await params;
  const cms = await getCmsPage(page);
  if (!cms) return { title: "Page not found" };
  return {
    title: cms.meta_title || cms.title,
    description: cms.meta_description || undefined,
  };
}

export default function CmsRoute({ params }: Props) {
  // Reading params is runtime data, so it goes inside <Suspense> (cacheComponents rule).
  return (
    <Suspense fallback={<CmsContentSkeleton />}>
      <CmsPageBody params={params} />
    </Suspense>
  );
}

async function CmsPageBody({ params }: Props) {
  const { page } = await params;
  const cms = await getCmsPage(page);
  if (!cms) notFound();

  const { lead, updated, html, headings } = parseCmsHtml(cms.content);

  return (
    <InfoPageShell
      identifier={cms.identifier}
      title={cms.content_heading || cms.title}
      lead={lead}
      updated={updated}
      headings={headings}
    >
      <CmsContent html={html} />
    </InfoPageShell>
  );
}
