import { permanentRedirect } from "next/navigation";

/** The old /about page now lives in Magento as the "about-us" CMS page. */
export default function About() {
  permanentRedirect("/about-us");
}
