import type { ReactNode } from "react";

/**
 * Thin "what you get" strip, shown directly under the hero — the place most
 * shoe stores put it, so shipping and returns are answered before any product is seen.
 * Static text: edit the wording here to match your real shipping and returns policy.
 */

const BADGES: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Free shipping over $75",
    text: "Delivered to your door",
    icon: <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
  },
  {
    title: "30-day returns",
    text: "Changed your mind? Send it back",
    icon: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />,
  },
  {
    title: "Secure payment",
    text: "Encrypted checkout",
    icon: <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2" />,
  },
  {
    title: "Here to help",
    text: "Real people, 7 days a week",
    icon: <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1z" />,
  },
];

export default function TrustBadges() {
  return (
    <section aria-label="What you get when you shop with us" className="border-b border-stone-200 bg-white">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-5 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
        {BADGES.map((badge) => (
          <li key={badge.title} className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-700">
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {badge.icon}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-stone-900">{badge.title}</p>
              <p className="truncate text-xs text-stone-500">{badge.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
