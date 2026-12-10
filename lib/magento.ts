import "server-only";

/**
 * Thrown when Magento rejects the customer token (expired, revoked, or wrong).
 * Magento tags these errors with category "graphql-authorization".
 * Callers catch it to treat the shopper as logged out.
 */
export class MagentoAuthError extends Error {}

type MagentoOptions = {
  /** Customer token from generateCustomerToken. Sent as "Authorization: Bearer …". */
  token?: string;
};

/**
 * Sends one GraphQL request to Magento and returns the `data` part.
 *
 * This runs only on the Next.js server (the "server-only" import makes the
 * build fail if a browser component ever imports it), so the Magento URL
 * and customer tokens are never exposed to shoppers.
 */
export async function magentoQuery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  { token }: MagentoOptions = {},
): Promise<T> {
  const url = process.env.MAGENTO_GRAPHQL_URL;
  if (!url) {
    throw new Error("MAGENTO_GRAPHQL_URL is not set. Add it to frontend/.env.local");
  }

  const body = JSON.stringify({ query, variables });

  // Temporary debug log — visible in the terminal where "npm run dev" runs.
  // Remove once sorting is confirmed working.
  if (query.includes("CategoryProducts")) {
    console.log("[Magento Debug] Sort query variables:", JSON.stringify(variables, null, 2));
  }

  // Magento store view code (Stores → All Stores). Store view 1 is "english" in this install;
  // override with MAGENTO_STORE_CODE in .env.local if it changes.
  const storeCode = process.env.MAGENTO_STORE_CODE || "english";
  const headers: Record<string, string> = { "Content-Type": "application/json", Store: storeCode };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, { method: "POST", headers, body });

  // Magento answers 401 for a bad/expired Bearer token on some versions.
  if (response.status === 401 && token) {
    throw new MagentoAuthError("Customer token is no longer valid");
  }
  if (!response.ok) {
    throw new Error(`Magento GraphQL returned HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    data?: T;
    errors?: { message: string; extensions?: { category?: string } }[];
  };

  // Magento answers HTTP 200 even when the query fails, with an `errors` array.
  if (json.errors?.length) {
    const message = `Magento GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`;
    if (json.errors.some((e) => e.extensions?.category === "graphql-authorization")) {
      throw new MagentoAuthError(message);
    }
    throw new Error(message);
  }
  if (!json.data) {
    throw new Error("Magento GraphQL returned no data");
  }
  return json.data;
}
