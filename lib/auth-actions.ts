"use server";

import { redirect, RedirectType } from "next/navigation";
import { magentoQuery } from "./magento";
import {
  clearCustomerToken,
  clearGuestCartId,
  getCustomerToken,
  getGuestCartId,
  setCustomerToken,
} from "./session";

/**
 * Customer sign-in, sign-up and sign-out — Server Actions backed by Magento.
 *
 * Magento flow (same as PWA Studio / Venia):
 *   Sign in  → generateCustomerToken(email, password) → keep the token in an httpOnly cookie
 *            → mergeCarts(guest cart → customer cart) so nothing in the bag is lost
 *   Sign up  → createCustomerV2 → then sign in exactly as above
 *   Sign out → revokeCustomerToken → delete the cookies
 *
 * Customers created here show up in Magento admin under Customers → All Customers.
 */

export type AuthFormState = {
  error?: string;
  /** Echo typed values back so the form isn't wiped on an error. Never includes the password. */
  values?: Record<string, string>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/** Only allow redirects to pages on this site (blocks "?redirect=https://evil.com"). */
function safeRedirect(target: string, fallback = "/account") {
  return target.startsWith("/") && !target.startsWith("//") ? target : fallback;
}

/** Strip our "Magento GraphQL error:" prefix so shoppers see Magento's own message. */
function magentoMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  return error.message.replace(/^Magento GraphQL error: /, "") || fallback;
}

async function generateToken(email: string, password: string): Promise<string> {
  const data = await magentoQuery<{ generateCustomerToken: { token: string } }>(
    `mutation SignIn($email: String!, $password: String!) {
      generateCustomerToken(email: $email, password: $password) { token }
    }`,
    { email, password },
  );
  return data.generateCustomerToken.token;
}

/**
 * Move whatever the shopper added as a guest into their customer cart.
 * Like Magento's quote merge on login. Failure here must not block sign-in.
 */
async function mergeGuestCart(token: string) {
  const guestCartId = await getGuestCartId();
  if (!guestCartId) return;

  try {
    const { customerCart } = await magentoQuery<{ customerCart: { id: string } }>(
      `query CustomerCartId { customerCart { id } }`,
      {},
      { token },
    );
    if (customerCart.id !== guestCartId) {
      await magentoQuery(
        `mutation MergeCarts($source: String!, $destination: String!) {
          mergeCarts(source_cart_id: $source, destination_cart_id: $destination) { total_quantity }
        }`,
        { source: guestCartId, destination: customerCart.id },
        { token },
      );
    }
  } catch (error) {
    // Usually means the guest cart was empty or already expired — nothing to merge.
    console.warn("[auth] cart merge skipped:", error instanceof Error ? error.message : error);
  }
  // From now on the cart is found through the customer token, not this cookie.
  await clearGuestCartId();
}

async function startSession(token: string) {
  await mergeGuestCart(token);
  await setCustomerToken(token);
}

/* ------------------------------------------------------------------ */
/* Sign in                                                             */
/* ------------------------------------------------------------------ */

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const redirectTo = safeRedirect(field(formData, "redirect"));
  const values = { email };

  if (!EMAIL_PATTERN.test(email) || !password) {
    return { error: "Please enter your email and password.", values };
  }

  try {
    const token = await generateToken(email, password);
    await startSession(token);
  } catch (error) {
    console.warn("[auth] sign-in failed:", error instanceof Error ? error.message : error);
    // Magento says "The account sign-in was incorrect or your account is disabled temporarily…"
    return { error: magentoMessage(error, "Sign-in failed. Please try again."), values };
  }

  // redirect() works by throwing, so it must be outside the try/catch above.
  // "replace" swaps the sign-in page out of the browser history, so pressing Back
  // afterwards can't show the old sign-in form to someone who is now signed in.
  redirect(redirectTo, RedirectType.replace);
}

/* ------------------------------------------------------------------ */
/* Sign up                                                             */
/* ------------------------------------------------------------------ */

/**
 * Magento's default password rules (Stores → Configuration → Customers →
 * Customer Configuration → Password Options): at least 8 characters and
 * 3 of these 4 kinds — lowercase, uppercase, digits, special characters.
 * Checked here for a friendly message; Magento checks again anyway.
 */
function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter((re) => re.test(password)).length;
  if (kinds < 3) {
    return "Password needs 3 of: lowercase letters, uppercase letters, numbers, special characters.";
  }
  return null;
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const firstname = field(formData, "firstname");
  const lastname = field(formData, "lastname");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const isSubscribed = formData.get("newsletter") === "on";
  const redirectTo = safeRedirect(field(formData, "redirect"));
  const values = { firstname, lastname, email };

  if (!firstname || !lastname) return { error: "Please enter your first and last name.", values };
  if (!EMAIL_PATTERN.test(email)) return { error: "Please enter a valid email address.", values };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, values };
  if (password !== confirm) return { error: "Passwords don't match.", values };

  try {
    await magentoQuery(
      `mutation SignUp($input: CustomerCreateInput!) {
        createCustomerV2(input: $input) { customer { email } }
      }`,
      { input: { firstname, lastname, email, password, is_subscribed: isSubscribed } },
    );
  } catch (error) {
    console.warn("[auth] sign-up failed:", error instanceof Error ? error.message : error);
    // e.g. "A customer with the same email address already exists in an associated website."
    return { error: magentoMessage(error, "Couldn't create your account. Please try again."), values };
  }

  try {
    await startSession(await generateToken(email, password));
  } catch (error) {
    // Account exists but auto sign-in failed — most often because Magento is set to
    // require email confirmation (Customer Configuration → Create New Account Options).
    console.warn("[auth] post-signup sign-in failed:", error instanceof Error ? error.message : error);
    redirect("/account/login?created=1", RedirectType.replace);
  }

  // Same as sign-in: take the register page out of the history.
  redirect(redirectTo, RedirectType.replace);
}

/* ------------------------------------------------------------------ */
/* Sign out                                                            */
/* ------------------------------------------------------------------ */

export async function signOut() {
  const token = await getCustomerToken();
  if (token) {
    try {
      await magentoQuery(`mutation SignOut { revokeCustomerToken { result } }`, {}, { token });
    } catch {
      // Already expired — nothing to revoke.
    }
  }
  await clearCustomerToken();
  // The customer's cart stays saved in Magento for their next sign-in.
  await clearGuestCartId();
  redirect("/");
}
