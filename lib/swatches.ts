/**
 * Swatch colours for the option labels in Magento's "color" attribute.
 * Shared by the PDP colour picker and the colour dots on product cards.
 * Add a line here when you add a new colour option in the admin.
 */
const SWATCH_HEX: Record<string, string> = {
  black: "#1c1917",
  white: "#ffffff",
  brown: "#6b3f23",
  tan: "#c8a27a",
  navy: "#1e2a4a",
  red: "#b91c1c",
  mustard: "#d4a017",
  blue: "#2563eb",
  skyblue: "#7dd3fc",
  green: "#15803d",
  yellow: "#facc15",
  grey: "#a8a29e",
  gray: "#a8a29e",
};

/** Hex colour for a label like "Black", or a neutral grey if we don't know it. */
export function swatchColor(label: string): string {
  return SWATCH_HEX[label.trim().toLowerCase()] ?? "#e7e5e4";
}
