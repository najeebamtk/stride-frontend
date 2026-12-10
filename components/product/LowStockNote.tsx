import { unstable_rethrow } from "next/navigation";
import { getLowStockQty } from "@/lib/catalog";

/**
 * "Only 3 left — order soon". Shown only when Magento reports low stock
 * (qty at or under the "Only X left Threshold" in Stores → Configuration).
 */
export default async function LowStockNote({ sku }: { sku: string }) {
  let qty: number | null = null;
  try {
    qty = await getLowStockQty(sku);
  } catch (error) {
    unstable_rethrow(error);
    console.warn("[pdp] stock level unavailable:", error instanceof Error ? error.message : error);
  }
  if (!qty) return null;

  return (
    <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800">
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
      </span>
      {qty === 1 ? "Last one left — order soon" : `Only ${qty} left — order soon`}
    </p>
  );
}
