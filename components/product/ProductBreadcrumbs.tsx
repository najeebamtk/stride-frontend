import Link from "next/link";
import { routes } from "@/lib/format";
import ChevronIcon from "@/components/ui/ChevronIcon";
import type { ProductDetail } from "@/lib/types";

/**
 * Product breadcrumbs: Home › Men's Shoes › Sneakers › Trail Running Shoes
 *
 * Picks the deepest category the product belongs to for the most specific path.
 */
export default function ProductBreadcrumbs({
  product,
}: {
  product: ProductDetail;
}) {
  const crumbs: { label: string; href: string }[] = [{ label: "Home", href: "/" }];

  const bestCategory = product.categories
    .filter((c) => c.breadcrumbs && c.breadcrumbs.length > 0)
    .sort((a, b) => (b.breadcrumbs?.length ?? 0) - (a.breadcrumbs?.length ?? 0))[0];

  if (bestCategory) {
    for (const bc of bestCategory.breadcrumbs ?? []) {
      crumbs.push({
        label: bc.category_name,
        href: routes.category(bc.category_url_path),
      });
    }
    crumbs.push({
      label: bestCategory.name,
      href: routes.category(bestCategory.url_path),
    });
  }

  crumbs.push({ label: product.name, href: "" });

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronIcon className="text-stone-300" />}
            {i < crumbs.length - 1 ? (
              <Link
                href={crumb.href}
                className="text-stone-500 transition-colors hover:text-stone-900"
              >
                {crumb.label}
              </Link>
            ) : (
              <span className="line-clamp-1 font-medium text-stone-900">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
