"use client";

import { useState } from "react";

/** Copies a coupon code to the clipboard and says "Copied" for a moment. */
export default function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (e.g. non-HTTPS): the code is on screen to copy by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-full border border-stone-900 px-4 py-2 text-sm font-semibold hover:bg-stone-900 hover:text-white"
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
    </button>
  );
}
