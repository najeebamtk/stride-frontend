/** Coloured pill for the order status ("Pending", "Processing", "Complete", "Canceled"…). */
export default function OrderStatusBadge({ status, className = "" }: { status: string; className?: string }) {
  const s = status.toLowerCase();
  const colour =
    s.includes("complete") || s.includes("delivered")
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : s.includes("cancel") || s.includes("closed")
        ? "bg-red-50 text-red-700 ring-red-200"
        : s.includes("process") || s.includes("ship")
          ? "bg-blue-50 text-blue-700 ring-blue-200"
          : "bg-amber-50 text-amber-700 ring-amber-200"; // pending, on hold…

  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${colour} ${className}`}>
      {status}
    </span>
  );
}
