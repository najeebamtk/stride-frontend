"use server";

import { magentoQuery } from "./magento";

/**
 * Newsletter sign-up, using Magento's built-in subscribeEmailToNewsletter mutation.
 * Subscribers appear in Magento admin under Marketing → Newsletter Subscribers.
 *
 * Guests can only subscribe when Stores → Configuration → Customers →
 * Newsletter → Subscription Options → "Allow Guest Subscription" is Yes.
 */

export type NewsletterState = {
  status: "idle" | "success" | "error";
  message: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeToNewsletter(
  _previous: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  try {
    const data = await magentoQuery<{ subscribeEmailToNewsletter: { status: string } }>(
      `mutation Subscribe($email: String!) {
        subscribeEmailToNewsletter(email: $email) { status }
      }`,
      { email },
    );

    // NOT_ACTIVATED = Magento's "Need to Confirm" setting is on and a confirmation email was sent.
    if (data.subscribeEmailToNewsletter.status === "NOT_ACTIVATED") {
      return { status: "success", message: "Almost there — check your inbox to confirm." };
    }
    return { status: "success", message: "You're in! Watch your inbox for new drops and offers." };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/already subscribed/i.test(message)) {
      return { status: "success", message: "You're already on the list — thanks!" };
    }
    console.error("[newsletter] subscribe failed:", error);
    return { status: "error", message: "Something went wrong. Please try again." };
  }
}
