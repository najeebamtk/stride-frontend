import type { ReactNode } from "react";

/** Centered card used by the sign-in and sign-up pages. */
export default function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 text-center text-sm text-stone-500">{subtitle}</p>
      <div className="mt-8 rounded-2xl border border-stone-200 p-6 shadow-sm sm:p-8">{children}</div>
    </div>
  );
}
