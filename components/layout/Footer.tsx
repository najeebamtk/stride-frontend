import Link from "next/link";
import { getCategoryTree } from "@/lib/catalog";
import { routes } from "@/lib/format";
import { INFO_NAV } from "@/lib/info-pages";
import { site } from "@/lib/site";

/**
 * Clean light footer matching the updated white header.
 * Category columns come from Magento's category tree; Help / Company link to content pages.
 */
export default async function Footer() {
  const categories = await getCategoryTree();

  return (
    <footer className="mt-24 border-t border-stone-200 bg-stone-50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-[1.4fr_repeat(6,1fr)] lg:px-8">
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Link href="/" className="text-lg font-bold tracking-tight text-stone-900">
            {site.name}
          </Link>
          <p className="mt-3 max-w-xs text-sm text-stone-500">{site.description}</p>
        </div>

        {categories.map((category) => (
          <div key={category.id}>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-900">
              <Link href={routes.category(category.url_path)} className="hover:underline">
                {category.name}
              </Link>
            </h3>
            <ul className="mt-3 space-y-2">
              {category.children.map((sub) => (
                <li key={sub.id}>
                  <Link
                    href={routes.category(sub.url_path)}
                    className="text-sm text-stone-500 hover:text-stone-900"
                  >
                    {sub.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {INFO_NAV.map((group) => (
          <div key={group.title}>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-900">{group.title}</h3>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-stone-500 hover:text-stone-900">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-stone-200">
        <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-stone-400 sm:px-6 lg:px-8">
          &copy; 2026 {site.name}. A headless storefront powered by Magento &amp; Next.js.
        </p>
      </div>
    </footer>
  );
}
