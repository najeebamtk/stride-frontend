// Shapes of the data we read from Magento GraphQL.
// Only the fields the storefront actually uses are listed.

export type Money = {
  value: number;
  currency: string;
};

export type Category = {
  id: number;
  name: string;
  url_key: string;
  url_path: string;
  position: number;
  product_count: number;
  include_in_menu: number;
  children: Category[];
};

export type CategoryDetail = Category & {
  meta_title: string | null;
  meta_description: string | null;
  description: string | null;
  image: string | null;
  breadcrumbs: Breadcrumb[] | null;
};

export type Breadcrumb = {
  category_id: number;
  category_name: string;
  category_url_path: string;
};

export type ProductSummary = {
  /** "SimpleProduct", "ConfigurableProduct"… Configurable ones need a size/colour picked before adding to cart. */
  __typename?: string;
  id: number;
  name: string;
  sku: string;
  url_key: string;
  small_image: { url: string; label: string | null } | null;
  /** Average review score as a percentage (80 = 4 stars). 0 when nobody has reviewed it. */
  rating_summary?: number;
  review_count?: number;
  price_range: {
    minimum_price: {
      regular_price: Money;
      final_price: Money;
      discount: { percent_off: number } | null;
    };
  };
  /** Configurable products only: used for the "4 colours · 6 sizes" hint on cards. */
  configurable_options?: {
    attribute_code: string;
    label: string;
    values: { value_index: number; label: string }[];
  }[];
};

/** A top-level category (Men's, Women's...) plus one product photo to use as its cover. */
export type CategoryWithCover = Category & {
  /** The category's own image from Magento admin (full URL), if one was uploaded. */
  image: string | null;
  /** First product photo in the category, used when there's no other image. */
  coverImage: { url: string; label: string | null } | null;
};

/* ---- Layered navigation / aggregations ---- */

export type AggregationOption = {
  label: string;
  value: string;
  count: number;
};

export type Aggregation = {
  attribute_code: string;
  label: string;
  options: AggregationOption[];
};

export type PageInfo = {
  current_page: number;
  page_size: number;
  total_pages: number;
};

export type CategoryProducts = {
  items: ProductSummary[];
  total_count: number;
  page_info: PageInfo;
  aggregations: Aggregation[];
};

/* ---- Product Detail Page ---- */

export type MediaGalleryEntry = {
  url: string;
  label: string | null;
  position: number;
  disabled: boolean;
};

export type ProductCategory = {
  name: string;
  url_path: string;
  breadcrumbs: Breadcrumb[] | null;
};

export type ProductDetail = ProductSummary & {
  meta_title: string | null;
  meta_description: string | null;
  short_description: { html: string } | null;
  description: { html: string } | null;
  stock_status: "IN_STOCK" | "OUT_OF_STOCK";
  media_gallery: MediaGalleryEntry[];
  categories: ProductCategory[];
  related_products: ProductSummary[];
  /** Only on configurable products: the pickers to show (Color, Size…). */
  configurable_options?: ConfigurableOption[];
  /** Only on configurable products: one entry per child product. */
  variants?: ConfigurableVariant[];
};

/* ---- Configurable products ---- */

/**
 * One picker on a configurable product, e.g. Color with values Black / White.
 * Same idea as the "Configurations" section in the Magento admin product form.
 */
export type ConfigurableOption = {
  attribute_code: string; // "color", "shoe_size"
  label: string;          // "Color", "Size"
  position: number;
  values: {
    /** Pass these to addProductsToCart as selected_options. */
    uid: string;
    value_index: number;  // the attribute option ID, e.g. 18 for Black
    label: string;        // "Black", "UK 8"
  }[];
};

/**
 * A child simple product and the option values it represents,
 * e.g. MENS-SNK-001-BLACK-UK8 = { color: Black, shoe_size: UK 8 }.
 * Magento only returns in-stock children unless "Display Out of Stock Products" is on.
 */
export type ConfigurableVariant = {
  attributes: { code: string; value_index: number }[];
  product: {
    sku: string;
    stock_status: "IN_STOCK" | "OUT_OF_STOCK";
    /** The colour's own photos (uploaded on the child product in admin). */
    media_gallery: MediaGalleryEntry[] | null;
    price_range: { minimum_price: { regular_price: Money; final_price: Money } };
  };
};

/* ---- Cart ---- */

export type CartItem = {
  /** Magento's cart item UID — used to update or remove the line. */
  uid: string;
  quantity: number;
  product: {
    name: string;
    sku: string;
    url_key: string;
    small_image: { url: string; label: string | null } | null;
  };
  prices: {
    price: Money;
    row_total: Money;
  };
  /** Only on configurable items, e.g. [{ option_label: "Size", value_label: "9" }]. */
  configurable_options?: { option_label: string; value_label: string }[];
  /** Custom options typed in by the shopper (gift card amount, recipient…). Raw from Magento. */
  customizable_options?: { customizable_option_uid: string; label: string; values: { value: string }[] }[];
  /** Set when this line is a Stride gift card (worked out in cart-data.ts). */
  gift_card?: GiftCardLine | null;
};

/** What the shopper typed when buying a gift card. */
export type GiftCardLine = {
  amount: number;
  recipient_name: string;
  recipient_email: string;
  sender_name: string;
  message: string;
};

export type Cart = {
  id: string;
  total_quantity: number;
  items: CartItem[];
  prices: {
    subtotal_excluding_tax: Money | null;
    grand_total: Money | null;
    discounts: { label: string; amount: Money }[] | null;
  };
  /** Coupon codes applied to this cart (Magento allows one by default). */
  applied_coupons: { code: string }[] | null;
  /** Gift wrapping, gift card… (Magento module Codilar_Gifting). */
  codilar_gift_options: CartGiftOptions | null;
};

/* ---- Gifting (Codilar_Gifting) ---- */

export type AppliedGiftCard = {
  code: string;
  /** How much of this order the card pays. */
  applied_amount: Money;
  /** Balance on the card right now. */
  balance: Money;
  remaining_after_order: Money;
  /** Why it can't be used any more (expired, disabled…), or null. */
  problem: string | null;
};

export type CartGiftOptions = {
  gift_wrap_available: boolean;
  gift_wrap_label: string;
  gift_wrap_fee: Money;
  gift_wrap: boolean;
  gift_wrap_amount: Money | null;
  gift_message_available: boolean;
  ship_as_gift: boolean;
  gift_receipt: boolean;
  gift_card: AppliedGiftCard | null;
  gift_card_available: boolean;
};

export type GiftMessage = { to: string; from: string; message: string };

export type GiftCardStatus = "ACTIVE" | "USED" | "EXPIRED" | "DISABLED";

/** A gift card the customer bought (My account, order detail). */
export type GiftCard = {
  code: string;
  initial_balance: Money;
  balance: Money;
  status: GiftCardStatus;
  expires_at: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
  sender_name: string | null;
  message: string | null;
  order_number: string | null;
  email_sent: boolean;
  created_at: string;
};

/** Everything the /gift-cards page needs to sell a card through addProductsToCart. */
export type GiftCardSettings = {
  product_sku: string;
  currency: string;
  preset_amounts: number[];
  min_amount: number;
  max_amount: number;
  lifetime_days: number;
  max_message_length: number;
  option_uids: {
    amount: string;
    recipient_name: string;
    recipient_email: string;
    sender_name: string;
    message: string;
  };
};

export type GiftCardBalance = {
  masked_code: string;
  balance: Money;
  status: GiftCardStatus;
  expires_at: string | null;
};

export type OrderGiftOptions = {
  gift_wrap: boolean;
  gift_wrap_amount: Money | null;
  ship_as_gift: boolean;
  gift_receipt: boolean;
  gift_message: GiftMessage | null;
  gift_card_code: string | null;
  gift_card_amount: Money | null;
  issued_gift_cards: GiftCard[];
};

/* ---- Customer ---- */

export type CustomerOrder = {
  number: string;
  order_date: string;
  status: string;
  total: { grand_total: Money };
};

/** One line of an order, for the My orders page. */
export type OrderLine = {
  /** Magento's order item ID — unique per line, even when the same shoe is ordered in two sizes. */
  id: string;
  product_name: string;
  product_sku: string;
  quantity_ordered: number;
  product_sale_price: Money;
  /** The size / colour picked, e.g. [{ label: "Size", value: "9" }]. Empty for simple products. */
  selected_options: { label: string; value: string }[] | null;
};

/** A full order with its lines and totals, for the My orders page. */
export type CustomerOrderDetail = CustomerOrder & {
  items: OrderLine[];
  total: { grand_total: Money; subtotal: Money; total_shipping: Money };
};

/** Address stored on an order (Magento's sales_order_address row). */
export type OrderAddress = {
  firstname: string;
  lastname: string;
  company: string | null;
  street: string[];
  city: string;
  region: string | null;
  postcode: string | null;
  country_code: string | null;
  telephone: string | null;
};

/** One line on the order detail page — adds the product link, photo and shipped/cancelled counts. */
export type OrderDetailLine = OrderLine & {
  product_url_key: string | null;
  quantity_shipped: number | null;
  quantity_canceled: number | null;
  quantity_refunded: number | null;
  product: { small_image: { url: string; label: string | null } | null } | null;
};

/** Everything the order detail page (/account/orders/[number]) shows. Like Magento's sales/order/view. */
export type CustomerOrderFull = {
  number: string;
  order_date: string;
  status: string;
  shipping_method: string | null;
  shipping_address: OrderAddress | null;
  billing_address: OrderAddress | null;
  payment_methods: { name: string; type: string }[] | null;
  applied_coupons: { code: string }[] | null;
  /** Null if Codilar_Gifting isn't installed. */
  codilar_gift_options: OrderGiftOptions | null;
  items: OrderDetailLine[];
  total: {
    grand_total: Money;
    subtotal: Money;
    total_shipping: Money;
    total_tax: Money;
    discounts: { label: string; amount: Money }[] | null;
  };
};

export type Customer = {
  firstname: string;
  lastname: string;
  email: string;
  is_subscribed: boolean;
  orders: { items: CustomerOrder[] } | null;
};

/**
 * Loyalty reward from Codilar_LoyaltyReward: a personal coupon issued the moment
 * the customer places their `orders_required`-th order (cancelled/refunded ones don't count).
 */
export type LoyaltyReward = {
  status: "LOCKED" | "AVAILABLE" | "USED";
  orders_placed: number;
  orders_required: number;
  discount_percent: number;
  /** Null while LOCKED. */
  coupon_code: string | null;
};

/* ---- Checkout ---- */

export type ShippingMethod = {
  carrier_code: string;
  method_code: string;
  carrier_title: string;
  method_title: string;
  amount: Money;
};

export type AvailableShippingMethod = ShippingMethod & {
  available: boolean;
  error_message: string | null;
};

export type CartAddress = {
  firstname: string;
  lastname: string;
  street: string[];
  city: string;
  region: { code: string | null; label: string | null; region_id: number | null } | null;
  postcode: string | null;
  country: { code: string; label: string };
  telephone: string | null;
};

export type ShippingCartAddress = CartAddress & {
  available_shipping_methods: AvailableShippingMethod[];
  selected_shipping_method: ShippingMethod | null;
};

/** The cart plus everything checkout needs. */
export type CheckoutCart = Cart & {
  email: string | null;
  /** True when nothing needs shipping (only gift cards): no delivery step. */
  is_virtual: boolean;
  shipping_addresses: ShippingCartAddress[];
  billing_address: CartAddress | null;
  /** Order-level gift message (Magento's own Cart.gift_message). */
  gift_message: GiftMessage | null;
  available_payment_methods: { code: string; title: string }[];
  selected_payment_method: { code: string } | null;
  prices: Cart["prices"] & { applied_taxes: { label: string; amount: Money }[] | null };
};

export type Country = {
  id: string;
  full_name_english: string;
  available_regions: { id: number; code: string; name: string }[] | null;
};

/** Values used to pre-fill the checkout address form. */
export type AddressDefaults = {
  email?: string;
  firstname?: string;
  lastname?: string;
  street1?: string;
  street2?: string;
  city?: string;
  country_code?: string;
  region_id?: number | null;
  region?: string;
  postcode?: string;
  telephone?: string;
};

/* ---- Reviews ---- */

export type ProductReview = {
  nickname: string;
  summary: string;
  text: string;
  /** Magento format "2026-12-08 10:15:00". */
  created_at: string;
  /** 0–100 (Magento stores ratings as percentages: 4 stars = 80). */
  average_rating: number;
  ratings_breakdown: { name: string; value: string }[];
};

export type ProductReviewsData = {
  /** 0–100, average of all approved reviews. */
  rating_summary: number;
  review_count: number;
  reviews: { items: ProductReview[] };
};

/** An active rating from Stores → Rating, e.g. "Rating" with values 1–5. */
export type RatingMetadata = {
  id: string;
  name: string;
  values: { value_id: string; value: string }[];
};

/* ---- Wishlist ---- */

export type WishlistProduct = ProductSummary & { stock_status?: "IN_STOCK" | "OUT_OF_STOCK" };

export type WishlistItem = {
  id: string;
  added_at: string;
  product: WishlistProduct;
};

export type Wishlist = {
  id: string;
  items: WishlistItem[];
};
