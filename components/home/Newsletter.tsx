import NewsletterForm from "@/components/home/NewsletterForm";
import { site } from "@/lib/site";

/** Newsletter sign-up band above the footer. The form saves to Magento's newsletter subscribers. */
export default function Newsletter() {
  return (
    // -mb-24 cancels the footer's mt-24 so this dark band sits flush on the footer.
    <section className="-mb-24 bg-dark">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Stay in the loop</p>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
          Be first to know about new drops
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-dark-text">
          Join the {site.name} newsletter for early access to new arrivals, weekly deals and style tips.
        </p>

        <div className="mx-auto mt-8 max-w-lg">
          <NewsletterForm />
        </div>
        <p className="text-xs text-dark-text/70">No spam. Unsubscribe anytime.</p>
      </div>
    </section>
  );
}
