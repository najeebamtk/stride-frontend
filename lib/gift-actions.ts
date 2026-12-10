"use server";

import { refresh } from "next/cache";
import { createGuestCart, resolveCart, STALE_CART, type CartRef } from "./cart-ref";
import { getGiftCardSettings } from "./gift-data";
import { magentoQuery } from "./magento";
import type { GiftCardBalance } from "./types";

/**
 * Server Actions for gifting (Magento module Codilar_Gifting).
 *
 * Same shape as cart-actions.ts: find the shopper's cart, call one Magento mutation,
 * refresh() so the page re-reads the cart. Magento does the maths and the rules
 * (allowed amounts, card balance, expiry); we only pre-check what we can, so the
 * shopper gets a quick, friendly message.
 */

export type GiftActionResult = { ok: true } | { ok: false; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;
const MAX_GIFT_MESSAGE = 500;

/** Strip our "Magento GraphQL error:" prefix so shoppers see Magento's own message. */
function magentoMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) return fallback;
  return error.message.replace(/^Magento GraphQL error: /, "") || fallback;
}

/* ------------------------------------------------------------------ */
/* Gift options at checkout: wrapping, gift receipt, gift message      */
/* ------------------------------------------------------------------ */

export type GiftOptionsInput = {
  giftWrap: boolean;
  giftReceipt: boolean;
  /** null = no message (removes any saved one). */
  message: { to: string; from: string; message: string } | null;
};

export async function saveGiftOptions(input: GiftOptionsInput): Promise<GiftActionResult> {
  const message = input.message
    ? { to: input.message.to.trim(), from: input.message.from.trim(), message: input.message.message.trim() }
    : null;

  if (message && message.message) {
    if (!message.to || !message.from) return { ok: false, message: "Please add who the message is to and who it's from." };
    if (message.to.length > MAX_NAME || message.from.length > MAX_NAME) {
      return { ok: false, message: `Names can be up to ${MAX_NAME} characters.` };
    }
    if (message.message.length > MAX_GIFT_MESSAGE) {
      return { ok: false, message: `The gift message can be up to ${MAX_GIFT_MESSAGE} characters.` };
    }
  }

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    await magentoQuery(
      `mutation SaveGiftOptions($input: CodilarGiftOptionsInput!) {
        setCodilarGiftOptionsOnCart(input: $input) { cart { id } }
      }`,
      {
        input: {
          cart_id: cart.cartId,
          gift_wrap: !!input.giftWrap,
          gift_receipt: !!input.giftReceipt,
          // An empty message tells Magento to delete the saved one.
          gift_message: message && message.message ? message : { to: "", from: "", message: "" },
        },
      },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[gift] saveGiftOptions failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: magentoMessage(error, "Couldn't save your gift options. Please try again.") };
  }
}

/* ------------------------------------------------------------------ */
/* Paying with a gift card                                             */
/* ------------------------------------------------------------------ */

export async function applyGiftCard(rawCode: string): Promise<GiftActionResult> {
  const code = rawCode.replace(/\s+/g, "").toUpperCase();
  if (!code) return { ok: false, message: "Please enter your gift card code." };
  if (code.length > 32) return { ok: false, message: "That doesn't look like a gift card code." };

  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    await magentoQuery(
      `mutation ApplyGiftCard($cartId: String!, $code: String!) {
        applyCodilarGiftCardToCart(input: { cart_id: $cartId, code: $code }) { cart { id } }
      }`,
      { cartId: cart.cartId, code },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[gift] applyGiftCard failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: magentoMessage(error, "Couldn't apply that gift card. Please try again.") };
  }
}

export async function removeGiftCard(): Promise<GiftActionResult> {
  try {
    const cart = await resolveCart({ create: false });
    if (!cart) return { ok: false, message: "Your bag is empty." };

    await magentoQuery(
      `mutation RemoveGiftCard($cartId: String!) {
        removeCodilarGiftCardFromCart(input: { cart_id: $cartId }) { cart { id } }
      }`,
      { cartId: cart.cartId },
      { token: cart.token },
    );

    refresh();
    return { ok: true };
  } catch (error) {
    console.warn("[gift] removeGiftCard failed:", error instanceof Error ? error.message : error);
    return { ok: false, message: "Couldn't remove the gift card. Please try again." };
  }
}

export type BalanceResult = { ok: true; card: GiftCardBalance } | { ok: false; message: string };

/** "How much is left on my card?" — no sign-in needed, the code is the key. */
export async function checkGiftCardBalance(rawCode: string): Promise<BalanceResult> {
  const code = rawCode.replace(/\s+/g, "").toUpperCase();
  if (!code) return { ok: false, message: "Please enter your gift card code." };
  if (code.length > 32) return { ok: false, message: "That doesn't look like a gift card code." };

  try {
    const data = await magentoQuery<{ codilarGiftCardBalance: GiftCardBalance }>(
      `query GiftCardBalance($code: String!) {
        codilarGiftCardBalance(code: $code) {
          masked_code
          balance { value currency }
          status
          expires_at
        }
      }`,
      { code },
    );
    return { ok: true, card: data.codilarGiftCardBalance };
  } catch (error) {
    return { ok: false, message: magentoMessage(error, "Couldn't check that card. Please try again.") };
  }
}

/* ------------------------------------------------------------------ */
/* Buying a gift card                                                  */
/* ------------------------------------------------------------------ */

export type BuyGiftCardInput = {
  amount: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  message: string;
};

export type BuyGiftCardResult =
  | { ok: true; totalQuantity: number }
  | { ok: false; message: string; field?: keyof BuyGiftCardInput };

type AddProductsResponse = {
  addProductsToCart: {
    cart: { total_quantity: number };
    user_errors: { code: string; message: string }[];
  };
};

/**
 * Adds a gift card to the bag with Magento's normal addProductsToCart.
 * The amount and recipient travel as the product's custom options ("entered_options");
 * Magento then sets the line price to the chosen amount.
 */
export async function addGiftCardToCart(input: BuyGiftCardInput): Promise<BuyGiftCardResult> {
  const settings = await getGiftCardSettings();
  if (!settings) return { ok: false, message: "Gift cards aren't available right now." };

  const amount = Math.round(Number(input.amount) * 100) / 100;
  const recipientName = String(input.recipientName ?? "").trim();
  const recipientEmail = String(input.recipientEmail ?? "").trim();
  const senderName = String(input.senderName ?? "").trim();
  const message = String(input.message ?? "").trim();

  const isPreset = settings.preset_amounts.includes(amount);
  if (!Number.isFinite(amount) || (!isPreset && (amount < settings.min_amount || amount > settings.max_amount))) {
    return {
      ok: false,
      field: "amount",
      message: `Please choose an amount between ${money(settings.min_amount, settings.currency)} and ${money(settings.max_amount, settings.currency)}.`,
    };
  }
  if (!recipientName) return { ok: false, field: "recipientName", message: "Please enter the recipient's name." };
  if (!EMAIL_PATTERN.test(recipientEmail)) {
    return { ok: false, field: "recipientEmail", message: "Please enter a valid email address for the recipient." };
  }
  if (!senderName) return { ok: false, field: "senderName", message: "Please enter your name." };
  if (recipientName.length > MAX_NAME || senderName.length > MAX_NAME) {
    return { ok: false, message: `Names can be up to ${MAX_NAME} characters.` };
  }
  if (message.length > settings.max_message_length) {
    return { ok: false, field: "message", message: `Your message can be up to ${settings.max_message_length} characters.` };
  }

  const uids = settings.option_uids;
  const item = {
    sku: settings.product_sku,
    quantity: 1,
    entered_options: [
      { uid: uids.amount, value: amount.toFixed(2) },
      { uid: uids.recipient_name, value: recipientName },
      { uid: uids.recipient_email, value: recipientEmail },
      { uid: uids.sender_name, value: senderName },
      ...(message ? [{ uid: uids.message, value: message }] : []),
    ],
  };

  const add = ({ cartId, token }: CartRef) =>
    magentoQuery<AddProductsResponse>(
      `mutation AddGiftCard($cartId: String!, $items: [CartItemInput!]!) {
        addProductsToCart(cartId: $cartId, cartItems: $items) {
          cart { total_quantity }
          user_errors { code message }
        }
      }`,
      { cartId, items: [item] },
      { token },
    );

  try {
    let cart = (await resolveCart({ create: true }))!;
    let result: AddProductsResponse;
    try {
      result = await add(cart);
    } catch (error) {
      if (cart.token || !(error instanceof Error) || !STALE_CART.test(error.message)) throw error;
      cart = { cartId: await createGuestCart() };
      result = await add(cart);
    }

    const userError = result.addProductsToCart.user_errors[0];
    if (userError) return { ok: false, message: userError.message };

    refresh();
    return { ok: true, totalQuantity: result.addProductsToCart.cart.total_quantity };
  } catch (error) {
    console.error("[gift] addGiftCardToCart failed:", error);
    return { ok: false, message: magentoMessage(error, "Couldn't add the gift card. Please try again.") };
  }
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
}
