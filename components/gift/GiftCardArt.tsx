import GiftIcon from "@/components/ui/GiftIcon";

/**
 * The Stride gift card itself: a dark card with the amount, like the one in the email.
 * `size="thumb"` is the small version used for gift card lines in the bag and order summary.
 */
export default function GiftCardArt({
  amount,
  to,
  size = "large",
  className = "",
}: {
  amount?: string;
  to?: string;
  size?: "large" | "thumb";
  className?: string;
}) {
  if (size === "thumb") {
    return (
      <div className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-dark p-2 text-white ${className}`}>
        <Glow />
        <GiftIcon className="relative h-4 w-4 text-accent" />
        <span className="relative text-[10px] font-bold leading-none">{amount}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[1.586] w-full overflow-hidden rounded-3xl bg-dark p-6 text-white shadow-2xl shadow-stone-900/20 sm:p-8 ${className}`}
    >
      <Glow />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg font-bold tracking-tight">Stride</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-dark-text">Gift card</p>
          </div>
          <GiftIcon className="h-7 w-7 text-accent" />
        </div>
        <div>
          {to && <p className="mb-1 truncate text-sm text-dark-text">For {to}</p>}
          <p className="text-4xl font-bold tracking-tight sm:text-5xl">{amount || "—"}</p>
          <p className="mt-3 font-mono text-xs tracking-[0.25em] text-dark-text">STRD-••••-••••-••••</p>
        </div>
      </div>
    </div>
  );
}

function Glow() {
  return (
    <>
      <span aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
      <span aria-hidden="true" className="absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-accent-hover/30 blur-3xl" />
    </>
  );
}
