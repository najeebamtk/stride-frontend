import "server-only";

import { cacheLife } from "next/cache";
import { magentoQuery, MagentoAuthError } from "./magento";
import { getCustomerToken } from "./session";
import type { AddressDefaults, Country } from "./types";

/**
 * Read-only data for the checkout page (changing the cart is in checkout-actions.ts).
 */

/**
 * Countries the store ships to, with their states/regions.
 * Comes from Stores → Configuration → General → Country Options → Allow Countries.
 * Rarely changes, so it's cached for a day ("use cache"), like any catalog data.
 */
export async function getCountries(): Promise<Country[]> {
  "use cache";
  cacheLife("days");

  const data = await magentoQuery<{ countries: Country[] }>(
    `query Countries {
      countries {
        id
        full_name_english
        available_regions { id code name }
      }
    }`,
  );
  return data.countries
    .filter((c) => c.full_name_english)
    .sort((a, b) => a.full_name_english.localeCompare(b.full_name_english));
}

type CustomerAddress = {
  firstname: string;
  lastname: string;
  street: string[];
  city: string;
  region: { region_id: number | null; region: string | null } | null;
  postcode: string | null;
  country_code: string;
  telephone: string | null;
  default_shipping: boolean;
};

/**
 * Pre-fill values for a signed-in customer: name, email and their default
 * shipping address from the address book (Customers → Addresses in admin).
 * Guests get an empty object.
 */
export async function getAddressDefaults(): Promise<AddressDefaults> {
  const token = await getCustomerToken();
  if (!token) return {};

  try {
    const { customer } = await magentoQuery<{
      customer: { email: string; firstname: string; lastname: string; addresses: CustomerAddress[] | null };
    }>(
      `query CheckoutCustomer {
        customer {
          email
          firstname
          lastname
          addresses {
            firstname
            lastname
            street
            city
            region { region_id region }
            postcode
            country_code
            telephone
            default_shipping
          }
        }
      }`,
      {},
      { token },
    );

    const addresses = customer.addresses ?? [];
    const address = addresses.find((a) => a.default_shipping) ?? addresses[0];

    return {
      email: customer.email,
      firstname: address?.firstname ?? customer.firstname,
      lastname: address?.lastname ?? customer.lastname,
      street1: address?.street[0],
      street2: address?.street[1],
      city: address?.city,
      country_code: address?.country_code,
      region_id: address?.region?.region_id,
      region: address?.region?.region ?? undefined,
      postcode: address?.postcode ?? undefined,
      telephone: address?.telephone ?? undefined,
    };
  } catch (error) {
    if (error instanceof MagentoAuthError) return {};
    throw error;
  }
}
