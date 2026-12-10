"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fades and slides its content up the first time it scrolls into view.
 * Cards inside an element marked `data-stagger` arrive one after another.
 * (The CSS lives in globals.css under "Scroll reveal".)
 *
 * Safe by default:
 * - The server renders everything visible; content is only hidden after this
 *   script runs, and only if it's still below the fold, so nothing flashes
 *   and the page still works without JavaScript.
 * - Does nothing for shoppers who turned on "reduce motion".
 */
export default function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Window has no size yet (background tab, prerender): never hide anything.
    if (window.innerHeight === 0) return;
    // Already on screen when the page loads: leave it alone.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.85) return;

    el.classList.add("reveal-pending");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.remove("reveal-pending");
        el.classList.add("reveal-in");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
