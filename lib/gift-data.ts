import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { magentoQuery, MagentoAuthError } from "./magento";
import { getCustomerToken } from "./session";
import type { CartItem, GiftCard, GiftCardLine, GiftCardSettings } from "./types";

/**
 * Read-only gift data from Magento (module Codilar_Gifting).
 * Changing things (applying a card, gift options) is in gift-actions.ts.
 */

const MONEY = "{ value currency }";

export const GIFT_CARD_FIELDS = `
  code
  initial_balance ${MONEY}
  balance ${MONEY}
  status
  expires_at
  recipient_name
  recipient_email
  sender_name
  message
  order_number
  email_sent
  created_at
`;

/**
 * Amounts, limits and option IDs for buying a gift card.
 * Null when gift cards are switched off in Magento (Stores > Configuration > Codilar > Gifting)
 * or the module isn't installed. Cached for an hour like the catalogue.
 */
export async function getGiftCardSettings(): Promise<GiftCardSettings | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("gift-card-settings");

  try {
    const data = await magentoQuery<{ codilarGiftCardSettings: GiftCardSettings | null }>(
      `query GiftCardSettings {
        codilarGiftCardSettings {
          product_sku
          currency
          preset_amounts
          min_amount
          max_amount
          lifetime_days
          max_message_length
          option_uids { amount recipient_name recipient_email sender_name message }
        }
      }`,
    );
    return data.codilarGiftCardSettings;
  } catch (error) {
    console.warn("[gift] could not load gift card settings:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Gift cards the signed-in customer has bought. Null for guests or an expired session. */
export async function getCustomerGiftCards(): Promise<GiftCard[] | null> {
  const token = await getCustomerToken();
  if (!token) return null;

  try {
    const data = await magentoQuery<{ customer: { codilar_gift_cards: GiftCard[] } }>(
      `query CustomerGiftCards { customer { codilar_gift_cards { ${GIFT_CARD_FIELDS} } } }`,
      {},
      { token },
    );
    return data.customer.codilar_gift_cards;
  } catch (error) {
    if (error instanceof MagentoAuthError) return null;
    console.warn("[gift] could not load gift cards:", error instanceof Error ? error.message : error);
    return [];
  }
}

/**
 * If this cart line is a gift card, read the recipient, message and amount the shopper
 * typed (Magento keeps them as the product's custom options).
 */
export function readGiftCardLine(item: CartItem, settings: GiftCardSettings | null): GiftCardLine | null {
  if (!settings || item.product.sku !== settings.product_sku) return null;
  const value = (uid: string) =>
    item.customizable_options?.find((o) => o.customizable_option_uid === uid)?.values[0]?.value ?? "";
  const uids = settings.option_uids;
  return {
    amount: item.prices.price.value,
    recipient_name: value(uids.recipient_name),
    recipient_email: value(uids.recipient_email),
    sender_name: value(uids.sender_name),
    message: value(uids.message),
  };
}
