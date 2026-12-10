import Link from "next/link";
import type { ReactNode } from "react";

/** Consistent heading for every homepage section: small eyebrow, title, optional subtitle and link. */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  link,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  link?: { href: string; label: string };
  /** Extra controls on the right (e.g. carousel arrows). */
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
        )}
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-2 text-stone-500">{description}</p>}
      </div>

      {link && (
        <Link
          href={link.href}
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 transition-colors hover:text-accent"
        >
          {link.label}
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </Link>
      )}
      {children}
    </div>
  );
}
