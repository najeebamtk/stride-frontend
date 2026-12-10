/**
 * Helpers that read the HTML of a Magento CMS page, so the storefront can lay it out
 * nicely while the text stays editable in admin (Content → Pages).
 *
 * Conventions in the page HTML (all optional — a page without them still renders):
 *   <p class="cms-lead">…</p>      → the intro, shown big in the page header
 *   <p class="cms-updated">…</p>   → "Last updated: …", shown in the header
 *   <h2>…</h2>                     → sections; listed in "On this page"
 *   <li><strong>Email:</strong> …  → on Contact Us, shown as contact cards
 */

export type CmsHeading = { id: string; text: string };

export type ParsedCms = {
  /** Inner HTML of the intro paragraph (may contain links). */
  lead: string | null;
  /** e.g. "9 December 2026" */
  updated: string | null;
  /** The rest of the page, with an id on every <h2> for the "On this page" links. */
  html: string;
  headings: CmsHeading[];
};

/** Plain text from a bit of HTML: tags removed, common entities decoded. */
function toText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&(#39|apos);/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseCmsHtml(content: string): ParsedCms {
  const found = { lead: null as string | null, updated: null as string | null };
  let html = content;

  html = html.replace(/<p class="cms-lead">([\s\S]*?)<\/p>/, (_, inner: string) => {
    found.lead = inner.trim();
    return "";
  });
  html = html.replace(/<p class="cms-updated">([\s\S]*?)<\/p>/, (_, inner: string) => {
    found.updated = toText(inner).replace(/^last updated:?\s*/i, "");
    return "";
  });

  const headings: CmsHeading[] = [];
  const used = new Set<string>();
  html = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (match, attrs: string, inner: string) => {
    const text = toText(inner);
    const existingId = /\sid="([^"]+)"/.exec(attrs)?.[1];
    if (existingId) {
      headings.push({ id: existingId, text });
      used.add(existingId);
      return match;
    }
    const base = slugify(text) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    headings.push({ id, text });
    return `<h2${attrs} id="${id}">${inner}</h2>`;
  });

  return { lead: found.lead, updated: found.updated, html: html.trim(), headings };
}

export type ContactDetail = {
  /** "Email", "Phone", "Hours", "Address"… */
  label: string;
  /** The value as HTML (may be a mailto: / tel: link). */
  html: string;
};

/**
 * Pulls the first list of "<li><strong>Label:</strong> value</li>" items (and the
 * heading just above it) out of the page, so Contact Us can show them as cards.
 */
export function extractContactDetails(html: string): { details: ContactDetail[]; html: string } {
  const list = /(<h2[^>]*>[\s\S]*?<\/h2>\s*)?<ul>((?:\s*<li>\s*<strong>[^<]+?:?<\/strong>[\s\S]*?<\/li>)+)\s*<\/ul>/.exec(html);
  if (!list) return { details: [], html };

  const details: ContactDetail[] = [];
  const item = /<li>\s*<strong>([^<]+?):?<\/strong>\s*([\s\S]*?)<\/li>/g;
  for (let m = item.exec(list[2]); m; m = item.exec(list[2])) {
    details.push({ label: toText(m[1]), html: m[2].trim() });
  }
  return { details, html: html.replace(list[0], "").trim() };
}
