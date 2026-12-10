"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { signOut } from "@/lib/auth-actions";
import { routes } from "@/lib/format";

/**
 * Account button + dropdown in the header (Amazon / Nike style).
 *
 *   Signed in:   [👤 Hi, Najeeba ˅]  →  My account · My orders · Sign out
 *   Signed out:  [👤 Sign in ˅]      →  [Sign in]  New here? Create an account
 *
 * Opens on hover (desktop) and on click/tap (touch screens, keyboard).
 * Closes when you move away, click outside, press Esc, or pick a link.
 *
 * Client component because it remembers "is the dropdown open". Who is signed in
 * is worked out on the server (HeaderUserLinks.tsx) and passed in as props.
 */
export default function AccountMenu({
  signedIn,
  firstName,
}: {
  signedIn: boolean;
  firstName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Click outside → close.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function clearTimer() {
    if (timer.current) clearTimeout(timer.current);
  }
  function openNow() {
    clearTimer();
    setOpen(true);
  }
  function closeSoon() {
    clearTimer();
    timer.current = setTimeout(() => setOpen(false), 150);
  }
  function closeNow() {
    clearTimer();
    setOpen(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  const label = signedIn ? (firstName ? `Hi, ${firstName}` : "Account") : "Sign in";

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={openNow}
      onMouseLeave={closeSoon}
      onKeyDown={(e) => e.key === "Escape" && closeNow()}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={signedIn ? "Account menu" : "Sign in or create an account"}
        className={`flex items-center gap-1.5 rounded-full px-2 py-2 text-sm font-medium transition-colors ${
          open ? "text-stone-900" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        <UserIcon />
        <span className="hidden max-w-[9rem] truncate lg:inline">{label}</span>
        <ChevronDown className={`hidden h-3.5 w-3.5 text-stone-400 transition-transform lg:block ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        role="menu"
        className={`absolute right-0 top-full z-50 w-64 pt-2 transition duration-150 ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_16px_40px_-12px_rgba(0,0,0,0.18)]">
          {signedIn ? (
            <>
              <div className="border-b border-stone-100 px-4 py-3.5">
                <p className="text-sm font-semibold text-stone-900">{firstName ? `Hi, ${firstName}` : "Welcome back"}</p>
                <p className="mt-0.5 text-xs text-stone-500">Manage your account and orders</p>
              </div>
              <ul className="py-1.5">
                <MenuLink href={routes.account} onClick={closeNow} icon={<UserIcon small />}>
                  My account
                </MenuLink>
                <MenuLink href={routes.orders} onClick={closeNow} icon={<BoxIcon />}>
                  My orders
                </MenuLink>
                <MenuLink href={routes.wishlist} onClick={closeNow} icon={<HeartIcon />}>
                  My wishlist
                </MenuLink>
                <MenuLink href={routes.cart} onClick={closeNow} icon={<BagIcon />}>
                  My bag
                </MenuLink>
              </ul>
              <div className="border-t border-stone-100 p-1.5">
                {/* Server Action form — same sign-out as the account page. */}
                <form action={signOut}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
                  >
                    <SignOutIcon />
                    Sign out
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="p-4">
              <p className="text-sm font-semibold text-stone-900">Welcome to Stride</p>
              <p className="mt-0.5 text-xs text-stone-500">Sign in to track orders and check out faster.</p>
              <Link
                href={routes.login}
                onClick={closeNow}
                role="menuitem"
                className="mt-4 flex w-full items-center justify-center rounded-full bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-700"
              >
                Sign in
              </Link>
              <p className="mt-3 text-center text-xs text-stone-500">
                New here?{" "}
                <Link
                  href={routes.register}
                  onClick={closeNow}
                  role="menuitem"
                  className="font-semibold text-stone-900 underline underline-offset-2"
                >
                  Create an account
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MenuLink({
  href,
  onClick,
  icon,
  children,
}: {
  href: string;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="px-1.5">
      <Link
        href={href}
        onClick={onClick}
        role="menuitem"
        className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
      >
        <span className="text-stone-400">{icon}</span>
        {children}
      </Link>
    </li>
  );
}

/* ——— Icons ——— */
function UserIcon({ small = false }: { small?: boolean }) {
  const size = small ? 16 : 20;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5M12 13v8" />
    </svg>
  );
}
function HeartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" />
    </svg>
  );
}
function BagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7h12l1 14H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
    </svg>
  );
}
function SignOutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-stone-400">
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="m10 17-5-5 5-5M5 12h11" />
    </svg>
  );
}
function ChevronDown({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
    </svg>
  );
}
