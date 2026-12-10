import type { GiftCardStatus } from "@/lib/types";

const STYLES: Record<GiftCardStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  USED: { label: "Used up", className: "bg-stone-100 text-stone-600 ring-stone-200" },
  EXPIRED: { label: "Expired", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  DISABLED: { label: "Not active", className: "bg-red-50 text-red-700 ring-red-200" },
};

export default function GiftCardStatusBadge({ status }: { status: GiftCardStatus }) {
  const style = STYLES[status] ?? STYLES.DISABLED;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.className}`}>
      {style.label}
    </span>
  );
}
