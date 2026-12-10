import Link from "next/link";
import type { PageInfo } from "@/lib/types";

/**
 * « Previous 1 2 3 Next »
 *
 * Each page number is a plain link with ?page=N, so it works without JavaScript.
 */
export default function Pagination({
  pageInfo,
  basePath,
  searchParams,
}: {
  pageInfo: PageInfo;
  basePath: string;
  /** Current search params, so we keep filters and sort when changing page. */
  searchParams: Record<string, string>;
}) {
  const { current_page, total_pages } = pageInfo;
  if (total_pages <= 1) return null;

  function pageUrl(page: number): string {
    const params = new URLSearchParams(searchParams);
    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  // Show at most 5 page numbers around the current page.
  const start = Math.max(1, current_page - 2);
  const end = Math.min(total_pages, start + 4);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  const base =
    "flex h-10 min-w-10 items-center justify-center rounded-full text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900";
  const navBtn = `${base} gap-1.5 border border-stone-300 px-4 font-medium text-stone-700 hover:border-stone-900 hover:text-stone-900`;

  return (
    <nav
      aria-label="Pagination"
      className="mt-16 flex flex-col items-center gap-4 border-t border-stone-200 pt-8"
    >
      <div className="flex items-center gap-1.5">
        {current_page > 1 && (
          <Link href={pageUrl(current_page - 1)} className={navBtn} aria-label="Previous page">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
            <span className="hidden sm:inline">Previous</span>
          </Link>
        )}

        {pages.map((p) => (
          <Link
            key={p}
            href={pageUrl(p)}
            aria-current={p === current_page ? "page" : undefined}
            aria-label={`Page ${p}`}
            className={`${base} px-3 ${
              p === current_page
                ? "bg-stone-900 font-semibold text-white"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            {p}
          </Link>
        ))}

        {current_page < total_pages && (
          <Link href={pageUrl(current_page + 1)} className={navBtn} aria-label="Next page">
            <span className="hidden sm:inline">Next</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </Link>
        )}
      </div>
      <p className="text-xs text-stone-500">
        Page {current_page} of {total_pages}
      </p>
    </nav>
  );
}
