"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

/**
 * Homepage hero slider: text on the left, a large photo on the right, and a
 * strip of small photos to jump between slides (they replace the old dots).
 *
 *   ┌───────────────────────────────────────────────────────────────┐
 *   │ (New season)                       ┌───────────────────┐ ┌──┐ │
 *   │ NEW SEASON,                        │                   │ │▣ │ │
 *   │ NEW KICKS                          │     big photo     │ ├──┤ │
 *   │ Explore the latest drops…          │                   │ │▢ │ │
 *   │ [Shop Sneakers] [See new arrivals] │                   │ ├──┤ │
 *   │ ‹ › ❚❚  01 / 04                    └───────────────────┘ │▢ │ │
 *   │                         Scroll down                      └──┘ │
 *   └───────────────────────────────────────────────────────────────┘
 *
 * Uses curated Unsplash images instead of Magento product photos.
 * In Magento terms: this is like the homepage slider widget
 * (often powered by a CMS block or a module like Nivo Slider).
 * In a production store, these banners would come from a CMS.
 *
 * Auto-advance rules (moving content must be pausable — WCAG 2.2.2):
 *   - A Pause / Play button stops it for good (until pressed again).
 *   - Hovering over the text, buttons or small photos, or tabbing into the slider,
 *     pauses it while you're there (unless Play was pressed: an explicit "keep going").
 *     Hovering the big photo does NOT pause, so a resting mouse doesn't stop it.
 *   - It never auto-advances for shoppers who turned on "reduce motion",
 *     or while the browser tab is in the background.
 *   - On phones you can swipe left / right.
 */

type Slide = {
  image: string;
  /** Short tag above the headline, e.g. "New season". */
  label: string;
  headline: string;
  subtitle: string;
  cta: string;
  href: string;
};

const SLIDES: Slide[] = [
  {
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1600&q=80&fit=crop",
    label: "New season",
    headline: "New Season, New Kicks",
    subtitle: "Explore the latest drops in sneakers, built for the streets.",
    cta: "Shop Sneakers",
    href: "/category/mens-shoes/mens-sneakers",
  },
  {
    image: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=1600&q=80&fit=crop",
    label: "Performance",
    headline: "Run Your Best",
    subtitle: "Performance running shoes engineered for every mile.",
    cta: "Shop Sports",
    href: "/category/mens-shoes/mens-sports-shoes",
  },
  {
    image: "https://images.unsplash.com/photo-1556906781-9a412961c28c?w=1600&q=80&fit=crop",
    label: "Everyday",
    headline: "Step Up Your Style",
    subtitle: "From casual to formal — find the perfect pair for every occasion.",
    cta: "Shop All",
    href: "/category/mens-shoes",
  },
  {
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=1600&q=80&fit=crop",
    label: "Women's collection",
    headline: "Bold Colours, Bold Moves",
    subtitle: "Stand out with this season's most vibrant collection.",
    cta: "Shop Women's",
    href: "/category/womens-shoes",
  },
];

const SLIDE_MS = 5000;
/** A horizontal drag of at least this many pixels counts as a swipe. */
const SWIPE_PX = 50;

export default function HeroBanner() {
  const [current, setCurrent] = useState(0);
  /**
   * The Pause / Play button's choice. "auto" = nobody pressed it yet: plays,
   * except for "reduce motion" shoppers. "playing" / "paused" = what they chose.
   */
  const [playState, setPlayState] = useState<"auto" | "playing" | "paused">("auto");
  /** Mouse is over the slider, or keyboard focus is inside it. */
  const [interacting, setInteracting] = useState(false);
  /** Shopper's OS setting "reduce motion", or the tab is in the background. */
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const goTo = useCallback((index: number) => {
    setCurrent((index + SLIDES.length) % SLIDES.length);
  }, []);
  const goNext = useCallback(() => setCurrent((prev) => (prev + 1) % SLIDES.length), []);
  const goPrev = useCallback(
    () => setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length),
    [],
  );

  // Watch the "reduce motion" setting and whether the tab is visible.
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReducedMotion(motion.matches);
    const onVisibility = () => setTabHidden(document.visibilityState === "hidden");
    onMotion();
    onVisibility();
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Rotation the shopper wants (button), then temporary pauses on top of it.
  // Pressing Play is an explicit request, so hover/focus no longer pause it after that.
  const wantsRotation = playState === "playing" || (playState === "auto" && !reducedMotion);
  const autoplay = wantsRotation && !tabHidden && (playState === "playing" || !interacting);

  // One timer per slide: changing slide (by arrow, dot or swipe) restarts the full 5 seconds.
  useEffect(() => {
    if (!autoplay) return;
    const timer = setTimeout(goNext, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [autoplay, current, goNext]);

  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // Mostly sideways and far enough: a swipe. Mostly up/down: the shopper is scrolling the page.
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  /** Spread onto the text, arrows and dots: hovering them pauses, hovering the photo doesn't. */
  const hoverPauses = {
    onMouseEnter: () => setInteracting(true),
    onMouseLeave: () => setInteracting(false),
  };

  const slide = SLIDES[current];
  const sectionRef = useRef<HTMLElement>(null);

  /** "Scroll down" cue: jump to the section right after the hero. */
  function scrollToNextSection() {
    const next = sectionRef.current?.nextElementSibling;
    next?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onFocus={() => setInteracting(true)}
      onBlur={(e) => {
        // Only resume when focus has left the slider entirely, not just moved between its buttons.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setInteracting(false);
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative w-full touch-pan-y overflow-hidden bg-stone-950 text-white"
    >
      {/* Soft light behind the photo (neutral, no colour) */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-1/2 h-[70%] w-[60%] -translate-y-1/2 rounded-full bg-white/[0.06] blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:px-8 lg:py-16 xl:min-h-[660px]">
        {/* ——— Left: text, buttons, controls ——— */}
        <div className="order-2 lg:order-1">
          {/* Announced to screen readers only when not auto-advancing. */}
          <div
            {...hoverPauses}
            aria-live={autoplay ? "off" : "polite"}
            role="group"
            aria-roledescription="slide"
            aria-label={`${current + 1} of ${SLIDES.length}`}
          >
            <p className="inline-flex rounded-full border border-white/25 px-3 py-1 text-xs font-semibold tracking-wide text-white/80">
              {slide.label}
            </p>
            <h2 className="mt-5 max-w-xl text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-balance sm:text-6xl xl:text-7xl">
              {slide.headline}
            </h2>
            <p className="mt-5 max-w-md text-base text-white/70 sm:text-lg">{slide.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={slide.href}
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-stone-900 transition hover:bg-stone-200"
              >
                {slide.cta}
                <ArrowRight />
              </Link>
              <Link
                href="/#new-arrivals"
                className="inline-flex items-center rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10"
              >
                See new arrivals
              </Link>
            </div>
          </div>

          {/* Previous / next, pause / play and position */}
          <div {...hoverPauses} className="mt-10 flex items-center gap-2">
            <ControlButton label="Previous slide" onClick={goPrev}>
              <ChevronLeft />
            </ControlButton>
            <ControlButton label="Next slide" onClick={goNext}>
              <ChevronRight />
            </ControlButton>
            <ControlButton
              label={wantsRotation ? "Pause slideshow" : "Play slideshow"}
              onClick={() => setPlayState(wantsRotation ? "paused" : "playing")}
            >
              {wantsRotation ? <PauseIcon /> : <PlayIcon />}
            </ControlButton>
            <p aria-hidden className="ml-3 text-sm tabular-nums text-white/60">
              <span className="font-semibold text-white">{String(current + 1).padStart(2, "0")}</span>
              {" / "}
              {String(SLIDES.length).padStart(2, "0")}
            </p>
          </div>
        </div>

        {/* ——— Right: big photo + small photos ——— */}
        <div className="order-1 flex flex-col gap-3 lg:order-2 lg:flex-row lg:items-end lg:gap-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-stone-900 lg:aspect-[5/4]">
            {SLIDES.map((s, i) => (
              <Image
                key={s.image}
                src={s.image}
                alt=""
                aria-hidden={i !== current}
                fill
                sizes="(min-width: 1280px) 640px, (min-width: 1024px) 52vw, 100vw"
                preload={i === 0}
                className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
                  i === current ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
          </div>

          {/* Small photos: click one to show that slide (phones: a row under the photo). */}
          <div {...hoverPauses} className="flex gap-3 lg:flex-col">
            {SLIDES.map((s, i) => (
              <button
                key={s.image}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}: ${s.headline}`}
                aria-current={i === current ? "true" : undefined}
                className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-16 sm:w-16 lg:h-[4.5rem] lg:w-[4.5rem] ${
                  i === current ? "border-white" : "border-white/15 opacity-60 hover:border-white/50 hover:opacity-100"
                }`}
              >
                <Image src={s.image} alt="" fill sizes="72px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll cue (laptops and up) */}
      <button
        type="button"
        onClick={scrollToNextSection}
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-white/50 transition hover:text-white lg:flex"
      >
        <span aria-hidden className="flex h-8 w-5 justify-center rounded-full border border-current pt-1.5">
          <span className="h-1.5 w-0.5 rounded-full bg-current motion-safe:animate-bounce" />
        </span>
        Scroll down
      </button>
    </section>
  );
}

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-white hover:bg-white hover:text-stone-900"
    >
      {children}
    </button>
  );
}

/* ——— Icons ——— */
function ChevronLeft() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
function ArrowRight() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5Z" />
    </svg>
  );
}
