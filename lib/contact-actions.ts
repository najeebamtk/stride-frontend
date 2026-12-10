"use server";

import { magentoQuery } from "./magento";

/**
 * Contact Us form, using Magento's built-in contactUs mutation: the same thing
 * Luma's /contact page posts to. Magento emails the message to the address in
 * Stores → Configuration → General → Contacts → Email Options → "Send Emails To".
 * (The form must be enabled there too: Contact Us → Enable Contact Us = Yes.)
 */

export type ContactField = "name" | "email" | "telephone" | "comment";

export type ContactState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Per-field problems, shown under each input. */
  errors?: Partial<Record<ContactField, string>>;
  /** What the shopper typed, so a failed submit doesn't wipe the form. */
  values?: Partial<Record<ContactField, string>>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d][\d\s()-]{5,24}$/;

export async function sendContactMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    telephone: String(formData.get("telephone") ?? "").trim(),
    comment: String(formData.get("comment") ?? "").trim(),
  };

  // Hidden "website" field: people never see it, spam bots fill it in.
  // Pretend it worked so the bot moves on, but send nothing.
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "success", message: "Thanks! Your message has been sent." };
  }

  const errors: ContactState["errors"] = {};
  if (!values.name) errors.name = "Please enter your name.";
  else if (values.name.length > 100) errors.name = "Please use 100 characters or fewer.";
  if (!EMAIL_PATTERN.test(values.email)) errors.email = "Please enter a valid email address.";
  if (values.telephone && !PHONE_PATTERN.test(values.telephone)) {
    errors.telephone = "Please enter a valid phone number, or leave it empty.";
  }
  if (values.comment.length < 10) errors.comment = "Please tell us a little more (at least 10 characters).";
  else if (values.comment.length > 2000) errors.comment = "Please keep your message under 2,000 characters.";

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please check the highlighted fields.", errors, values };
  }

  try {
    const data = await magentoQuery<{ contactUs: { status: boolean } }>(
      `mutation ContactUs($input: ContactUsInput!) {
        contactUs(input: $input) { status }
      }`,
      {
        input: {
          name: values.name,
          email: values.email,
          comment: values.comment,
          ...(values.telephone ? { telephone: values.telephone } : {}),
        },
      },
    );
    if (!data.contactUs.status) throw new Error("contactUs returned status false");
    return {
      status: "success",
      message: `Thanks, ${values.name.split(" ")[0]}! We've received your message and will reply to ${values.email}.`,
    };
  } catch (error) {
    console.error("[contact] send failed:", error);
    return {
      status: "error",
      message: "Sorry, we couldn't send your message right now. Please try again, or email us instead.",
      values,
    };
  }
}
