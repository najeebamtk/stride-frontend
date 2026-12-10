/**
 * Body of a Magento CMS page.
 *
 * The HTML is written in the Magento admin, so it can't carry Tailwind classes:
 * it's styled by the "cms-content" rules in app/globals.css (headings, lists,
 * links, FAQ questions…). Only admins can write it, which is why it's safe to
 * insert as HTML. The header, menus and "On this page" come from InfoPageShell.
 */
export default function CmsContent({ html }: { html: string }) {
  return <div className="cms-content" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Placeholder while a page loads (same shape as InfoPageShell's header). */
export function CmsContentSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="border-b border-stone-200 bg-stone-50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
          <div className="h-4 w-32 rounded bg-stone-200" />
          <div className="mt-6 h-12 w-2/3 max-w-xl rounded bg-stone-200" />
          <div className="mt-6 h-5 w-full max-w-2xl rounded bg-stone-200" />
          <div className="mt-3 h-5 w-4/5 max-w-xl rounded bg-stone-200" />
        </div>
      </div>
      <div className="mx-auto max-w-3xl space-y-3 px-4 py-12 sm:px-6">
        <div className="h-4 w-full rounded bg-stone-100" />
        <div className="h-4 w-11/12 rounded bg-stone-100" />
        <div className="h-4 w-4/5 rounded bg-stone-100" />
      </div>
    </div>
  );
}
