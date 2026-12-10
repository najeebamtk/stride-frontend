import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { magentoQuery } from "./magento";

/**
 * Content pages (About Us, FAQ, Privacy Policy…) come from Magento's CMS:
 * admin → Content → Pages. Each page's "URL Key" becomes its address on the
 * storefront: URL Key "about-us" → /about-us. Same idea as Magento's own CMS router.
 */

export type CmsPage = {
  identifier: string;
  title: string;
  content_heading: string | null;
  /** HTML from the admin editor. Magento has already processed {{widget}} / {{media}} directives. */
  content: string;
  meta_title: string | null;
  meta_description: string | null;
};

/** Magento's built-in pages that shouldn't get their own storefront URL. */
const NOT_PUBLIC = new Set([
  "home", // the Next.js homepage is built from components, not this page
  "no-route", // Magento's 404 page
  "enable-cookies",
  "privacy-policy-cookie-restriction-mode", // Magento's sample policy; ours is "privacy-policy"
]);

/** Valid URL keys only: letters, digits, dashes, underscores. */
const URL_KEY = /^[a-z0-9][a-z0-9_-]{0,99}$/i;

/**
 * One CMS page by URL key, or null if it doesn't exist / is disabled / isn't public.
 * Cached for an hour like the catalog; edits in admin show up after that
 * (or right away after restarting the dev server).
 */
export async function getCmsPage(identifier: string): Promise<CmsPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("cms");

  if (!URL_KEY.test(identifier) || NOT_PUBLIC.has(identifier.toLowerCase())) return null;

  try {
    const data = await magentoQuery<{ cmsPage: CmsPage | null }>(
      `query CmsPage($identifier: String!) {
        cmsPage(identifier: $identifier) {
          identifier
          title
          content_heading
          content
          meta_title
          meta_description
        }
      }`,
      { identifier },
    );
    return data.cmsPage;
  } catch (error) {
    // Magento answers a missing or disabled page with an error, not null.
    if (error instanceof Error && /doesn.t exist|not found|no such entity/i.test(error.message)) {
      return null;
    }
    throw error;
  }
}
