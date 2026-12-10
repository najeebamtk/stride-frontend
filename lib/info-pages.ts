/**
 * The customer-information pages, grouped the way they appear in the footer
 * and in the side menu on each page. All are Magento CMS pages except Contact Us,
 * which is a CMS page plus a form (app/contact-us).
 *
 * Add a page in Magento admin first, then add a line here so it shows in the menus.
 */
export const INFO_NAV = [
  {
    title: "Help",
    links: [
      { label: "Contact us", href: "/contact-us" },
      { label: "FAQ", href: "/faq" },
      { label: "Shipping & returns", href: "/shipping-returns" },
      { label: "Gift cards", href: "/gift-cards" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about-us" },
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms & conditions", href: "/terms-and-conditions" },
    ],
  },
];

/** Optional header photo per page (by URL key). Pages not listed get a text-only header. */
export const INFO_PAGE_IMAGES: Record<string, { src: string; alt: string }> = {
  "about-us": {
    src: "https://images.unsplash.com/photo-1556906781-9a412961c28c?w=1200&q=80&fit=crop",
    alt: "Close-up of a pair of sneakers worn outdoors",
  },
};
