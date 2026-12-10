"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Horizontal, swipeable product row.
 *
 * Scrolling itself is plain CSS (overflow-x + scroll-snap), so it works with touch
 * and trackpads even before JavaScript loads. JavaScript only powers the arrow buttons.
 * The product cards are rendered on the server and passed in as children.
 */
/**
 * Every card row on the homepage uses this size: 4 across on laptops, 3 on tablets,
 * and a bit under 2 on phones so the edge of the next card shows the row scrolls.
 * Four across keeps the photos big, the way most shoe stores show them.
 */
export const PRODUCT_ITEM_WIDTH =
  "w-[72%] sm:w-[calc((100%-1.5rem)/2.2)] md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]";

export default function ProductCarousel({
  heading,
  label,
  children,
  itemClassName = PRODUCT_ITEM_WIDTH,
}: {
  heading: ReactNode;
  label: string;
  children: ReactNode;
  /** Width of each item. Default: the same size as the "Trending now" grid cards. */
  itemClassName?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    // ResizeObserver also fires once right away, which sets the initial arrow state.
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);
    el.addEventListener("scroll", updateArrows, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", updateArrows);
    };
  }, [updateArrows]);

  function scroll(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: "smooth" });
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0 flex-1">{heading}</div>
        <div className="hidden shrink-0 gap-2 sm:flex">
          <ArrowButton direction={-1} disabled={!canPrev} onClick={() => scroll(-1)} />
          <ArrowButton direction={1} disabled={!canNext} onClick={() => scroll(1)} />
        </div>
      </div>

      <div
        ref={trackRef}
        data-stagger
        role="region"
        aria-label={label}
        tabIndex={0}
        className="-mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-accent sm:mx-0 sm:scroll-px-0 sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <div className={`shrink-0 snap-start ${itemClassName}`}>
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}

function ArrowButton({
  direction,
  disabled,
  onClick,
}: {
  direction: 1 | -1;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 1 ? "Scroll right" : "Scroll left"}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-300 text-stone-900 transition-all duration-200 hover:border-stone-900 hover:bg-stone-900 hover:text-white disabled:pointer-events-none disabled:opacity-30"
    >
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={direction === 1 ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"} />
      </svg>
    </button>
  );
}
