/**
 * Read-only stars. `percent` is Magento's 0–100 scale (80 = 4 stars),
 * so half stars and partial fills work: the gold layer is clipped to that width.
 */
export default function StarRating({
  percent,
  size = 16,
  className = "",
}: {
  percent: number;
  size?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      role="img"
      aria-label={`${(clamped / 20).toFixed(1)} out of 5 stars`}
    >
      <Stars size={size} className="text-stone-200" />
      <span className={`absolute inset-y-0 left-0 overflow-hidden ${FILL[Math.round(clamped / 10)]}`}>
        <Stars size={size} className="text-amber-500" />
      </span>
    </span>
  );
}

/**
 * Fill widths in 10% steps (= half stars). Written out in full so Tailwind
 * can see every class at build time; a runtime `w-[${n}%]` would not exist in the CSS.
 */
const FILL = [
  "w-0", "w-[10%]", "w-[20%]", "w-[30%]", "w-[40%]", "w-[50%]",
  "w-[60%]", "w-[70%]", "w-[80%]", "w-[90%]", "w-full",
];

function Stars({ size, className }: { size: number; className: string }) {
  return (
    <span className={`flex gap-0.5 ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill="currentColor" className="shrink-0">
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
        </svg>
      ))}
    </span>
  );
}
