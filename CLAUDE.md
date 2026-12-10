# Stride — Footwear E-Commerce Storefront

## What This Is
A headless e-commerce storefront for footwear. Next.js is the frontend, Magento 2 is the backend.
Store name: **Stride** ("Shoes for every step").

## Architecture
- **Frontend:** `/home/codilar/nextjs-magento/frontend` — Next.js 16, React 19, Tailwind CSS 4, App Router
- **Backend:** `/var/www/magento` — Magento 2.4.8, GraphQL API at `http://localhost/graphql`
- Magento owns all data and admin: products, categories, customers, orders, CMS pages
- Next.js is the storefront only — it reads and writes through Magento's GraphQL API
- **Admin API user:** apiadmin / ApiAdmin@123 (used for REST calls when the admin UI is awkward)

## How the frontend talks to Magento (the pattern used everywhere)
1. **`lib/magento.ts`** — `magentoQuery()` sends one GraphQL request. `import "server-only"`, so it can
   never reach the browser. Adds the `Store: english` header and the customer Bearer token.
2. **`lib/*.ts` data functions** (`catalog.ts`, `cms.ts`, `cart-data.ts`, `customer.ts`…) — read data.
   Most are cached with `"use cache"` + `cacheLife("hours")` + `cacheTag(...)`.
3. **`lib/*-actions.ts` Server Actions** (`"use server"`) — writes: add to cart, login, checkout,
   newsletter, contact, reviews, wishlist. Called straight from Client Components; no API routes.
4. **Components** render the result. Only components needing state/clicks are `"use client"`.

Magento analogy: `lib/*.ts` ≈ service/repository classes, Server Actions ≈ frontend controllers,
`"use cache"` ≈ block cache.

## Magento data
- **Root category:** Footwear (ID 17), root of Main Website Store
- **4 top-level categories:** Men's Shoes (18), Women's Shoes (25), Kids' Shoes (32), Unisex (37, url_path `unisex-shoes`)
- **19 subcategories**, e.g. Sneakers (19), Formal Shoes (20), Light-Up Shoes (36)
- **~77 visible products**, all with images, prices, descriptions
- **No product reviews and no discounts yet** — so star ratings and the sale banner stay hidden by design

### Configurable products
3 products are configurable (colour × UK size), with 60 child products:
- `MENS-SNK-001` Classic Leather Sneakers — White, Black, Navy
- `MENS-SNK-002` Urban Canvas High-Tops — Mustard, Black, White, Red
- `MENS-FRM-001` Oxford Dress Shoes — Black, Brown, Tan

Attributes: **`color`** (ID 93) and **`shoe_size`** (ID 144, label "Size", UK 6–11). Both global, in the
Default attribute set. Child SKU pattern: `MENS-SNK-001-BLACK-UK8`. Each child carries its own colour
photo, so the PDP gallery switches when a colour is picked. A few sizes have 0 stock on purpose.

### Custom Magento modules (`app/code/Codilar/`)
- **`Codilar_LoyaltyReward`** — 3 completed orders earn a personal single-use 30% coupon `LOYAL30-…`.
  Exposes `customer { loyalty_reward { status orders_placed orders_required discount_percent coupon_code } }`.
  `ORDERS_REQUIRED = 3` in `Model/Config.php`; the 30% itself is a cart price rule in admin.
- **`Codilar_BestSellersGraphQl`** — `bestSellingProducts(days, pageSize) { sku }`, counts real order
  lines for "Trending now". The frontend falls back to biggest-discount order if it's unavailable.
- **`Codilar_Gifting`** — gift wrapping (paid, a quote total), gift message (Magento's own GiftMessage,
  turned on by a data patch), "ship as a gift" + gift receipt flags, and gift cards. Community Edition has
  no gift wrap/gift card, so this module adds them. Settings: Stores > Configuration > Codilar > Gifting
  (wrap fee $4.99, amounts 25/50/100/150, custom $10–500, valid 365 days, card goes live when the order is
  **invoiced**). Admin: Marketing > Gift Cards > Gift Card Accounts. Gift card product: virtual SKU
  `STRIDE-GIFT-CARD` with custom options found by option SKU (`giftcard_amount`, `giftcard_recipient_name`,
  `giftcard_recipient_email`, `giftcard_sender_name`, `giftcard_message`). GraphQL:
  `cart { codilar_gift_options }`, `setCodilarGiftOptionsOnCart`, `applyCodilarGiftCardToCart`,
  `removeCodilarGiftCardFromCart`, `codilarGiftCardSettings`, `codilarGiftCardBalance(code)`,
  `customer { codilar_gift_cards }`, `CustomerOrder.codilar_gift_options`.
  Gift card money is taken off the card when the order is placed; cancel/credit memo puts it back.
- **`Codilar_StoreSetup`** — had a file-permission issue that broke the admin; fixed with
  `sudo chmod -R a+rX app/code/Codilar/StoreSetup`.

### CMS content pages (admin → Content → Pages)
`about-us`, `faq`, `shipping-returns`, `contact-us`, `privacy-policy`, `terms-and-conditions`.
Any enabled CMS page is served automatically at `/<url-key>` by `app/[page]/page.tsx` — no code change
needed to add one. Still contains **[square-bracket placeholders]** (legal name, hours, dispatch times).

## What's built on the storefront
Home (hero slider, trust strip, categories, new arrivals, promo tiles, trending, sale banner, recently
viewed, newsletter) · Category pages with filters/sort/pagination · Search · PDP with colour+size pickers,
gallery, reviews, related, recently viewed · Cart + mini cart · Checkout + success page · Account
(login, register, orders, order detail, wishlist) · Loyalty reward (card, cart button, popup, banner) ·
Welcome offer popup · Content pages + contact form · Shop all (`/products`) · Gifting: `/gift-cards`
(buy + balance check), checkout "ship as a gift" + separate billing address, "Gift options" step
(wrap, message, gift receipt), gift card box in the order summary, gift-card-only bags skip delivery,
"My gift cards" on /account, gift details on the order page.

## Key files
| Area | File |
|---|---|
| Magento client | `lib/magento.ts` |
| Catalog + home data | `lib/catalog.ts` |
| CMS pages | `lib/cms.ts`, `lib/cms-html.ts`, `app/[page]/page.tsx` |
| Cart | `lib/cart-actions.ts`, `lib/cart-data.ts` |
| Product card | `components/product/QuickAddProductCard.tsx` (with quick add), `ProductCard.tsx` (plain) |
| Configurable picker | `components/product/ConfigurableAddToCart.tsx` + `VariantImageContext.tsx` |
| Home sections | `components/home/*` |
| Footer / page links | `lib/info-pages.ts` |
| Colour swatches | `lib/swatches.ts` — add a line here for every new colour option |
| Gifting | `lib/gift-data.ts`, `lib/gift-actions.ts`, `components/gift/*`, `components/checkout/GiftOptionsForm.tsx`, `components/checkout/GiftCardForm.tsx`, `app/gift-cards/page.tsx` |

## Conventions
- **Width:** every section is `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8` (1280px), matching the header.
- **Section padding:** `py-16 lg:py-20`. Light bands (`bg-stone-50`) alternate with white.
- **Headings:** `SectionHeading` (eyebrow + title + description, optional "View all" link).
- **Product rows:** `ProductCarousel` — one row, 4 cards across on laptops, arrows + swipe.
- Tailwind classes only; no inline styles.

## Tech rules
- Next.js 16 with `cacheComponents: true` — do **not** use `cache: "no-store"` on fetch
- Runtime data (`params`, `cookies()`) must be inside `<Suspense>`
- GraphQL endpoint is `http://localhost/graphql` — never `demo.mage-os.org`
- Data is cached for an hour: after a Magento change, restart `npm run dev` to see it immediately
- A long-running dev tab can serve stale JS; hard-refresh (Ctrl+Shift+R) before reporting a bug

## Who is building this
A Magento backend developer learning Next.js. Explain frontend concepts simply, and use Magento
analogies where they help ("Suspense is like Magento's block lazy loading").

## SKU naming
`MENS-SNK-001` (Men's Sneakers), `WMNS-HL-001` (Women's Heels), `KIDS-SCH-001` (Kids' School Shoes),
`UNI-SLD-001` (Unisex Slides).

## Commands
```bash
cd /home/codilar/nextjs-magento/frontend && npm run dev    # start the storefront
cd /var/www/magento && php bin/magento cache:flush         # flush Magento cache
cd /var/www/magento && php bin/magento indexer:reindex     # reindex (needed after price/stock changes)
```

## Known gaps
- Contact form: Magento can't send the email on this machine, so submitting returns an error. Either set
  Mail Sending Settings → Disable Email Communications = Yes, or configure SMTP/Mailpit.
- No reviews and no discounts in the catalogue yet (star ratings and the sale banner stay hidden).
- Policy pages still contain placeholders and have not been checked by a lawyer.
- Promo tiles and category photos use Unsplash images, not the store's own photography.
