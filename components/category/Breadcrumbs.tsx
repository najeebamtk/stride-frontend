import Link from "next/link";
import { routes } from "@/lib/format";
import ChevronIcon from "@/components/ui/ChevronIcon";
import type { Breadcrumb, CategoryDetail } from "@/lib/types";

/**
 * Category breadcrumbs: Home › Men's Shoes › Sneakers
 *
 * Uses proper chevron icons instead of text arrows for a polished look.
 * The last item (current page) is styled differently and not a link.
 */
export default function Breadcrumbs({ category }: { category: CategoryDetail }) {
  const crumbs: { label: string; href: string }[] = [
    { label: "Home", href: "/" },
    ...(category.breadcrumbs ?? []).map((b: Breadcrumb) => ({
      label: b.category_name,
      href: routes.category(b.category_url_path),
    })),
    { label: category.name, href: routes.category(category.url_path) },
  ];

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-[13px]">
        {crumbs.map((crumb, i) => (
          <li key={crumb.href} className="flex items-center gap-1.5">
            {i > 0 && <ChevronIcon className="text-stone-300" />}
            {i < crumbs.length - 1 ? (
              <Link
                href={crumb.href}
                className="text-stone-500 transition-colors hover:text-stone-900"
              >
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-stone-900">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
