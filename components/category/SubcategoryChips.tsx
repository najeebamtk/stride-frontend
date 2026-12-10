import Link from "next/link";
import { routes } from "@/lib/format";
import type { Category } from "@/lib/types";

/** Row of quick-links to child categories, e.g. "Sneakers", "Boots"… on a parent page. */
export default function SubcategoryChips({ children: subs }: { children: Category[] }) {
  if (subs.length === 0) return null;

  return (
    <nav aria-label="Subcategories" className="-mx-4 px-4 sm:mx-0 sm:px-0">
      {/* Scrolls sideways on small screens instead of wrapping into many rows */}
      <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        {subs.map((sub) => (
          <li key={sub.id} className="shrink-0">
            <Link
              href={routes.category(sub.url_path)}
              className="inline-flex h-9 items-center rounded-full bg-stone-100 px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-900 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
            >
              {sub.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
