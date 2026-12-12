# BCN Shop Operations Runbook

This is the working checklist for running the Base Camp North shop without having to remember every moving part.

## Daily Check

1. Open the owner admin page: `https://shop.basecampnorthpa.com/admin`.
2. Check `Orders` first.
3. Work from `New` and `Open` orders before editing catalog items.
4. For pickup orders, use the pickup message button, then mark the order ready when it is staged.
5. For shipping orders, copy the shipping address, pack the order, then update the order status.
6. Check Stripe only when money or webhook status looks wrong.

## Order Flow

1. Customer pays through Stripe Checkout.
2. Stripe sends `checkout.session.completed` to the webhook.
3. The webhook saves the order and order items in Supabase.
4. Inventory is reduced after the order is saved.
5. The admin order screen becomes the working queue.

If Stripe shows a successful payment but the admin screen does not show an order, check the Stripe webhook delivery log first.

## Catalog Upkeep

Use the catalog filters as the first sweep:

- `Needs Photo`: products without a product image.
- `Low Stock`: active products with 1 to 5 available.
- `Sold Out`: active products with no available inventory.
- `Hidden`: inactive products that are not visible to customers.

Keep product names plain and searchable. Use variants for pack size, pot size, seed counts, or other customer choices.

## Product Options

Examples:

- `25 seed pack`
- `50 seed pack`
- `1 gallon pot`
- `Bare root`
- `Local pickup only`

Each variant should have its own price, SKU when useful, inventory count, and active or hidden status.

## Photos

Use the product photo area to add images directly from the admin screen. You can upload one image or a batch of images at once.

Best practice:

1. Add one clear primary image.
2. Keep the first image focused on the item being sold.
3. Use secondary images for leaf, fruit, seed, bark, or scale details.
4. Delete old or confusing images instead of letting them pile up.
5. Use `Make primary` when a different image should be the storefront image.
6. Use the photo note field for simple alt text, such as `Chestnut seed pack` or `Elderberry cutting bundle`.

## Inventory Rules

- Reduce inventory only through successful paid orders or intentional admin edits.
- Use `Sold out` on a variant when the option should stay listed but cannot be purchased.
- Hide products when the entire item should leave the storefront.
- If inventory looks wrong, compare the admin order list to recent Stripe payments.

## Payment Checks

Stripe is the source of truth for payment. Supabase is the source of truth for fulfillment work.

Check Stripe when:

- An order does not appear.
- A customer says they paid but the admin screen is empty.
- A webhook delivery is failing.
- A refund is needed.

## Shipping Setup

Phase 3 shipping quotes use the product Shipping section before checkout starts.
For a product to be shippable, the admin should set:

- shipping class
- packed weight
- package preset or custom packed dimensions
- Ground Advantage, expedited, ships-alone, surcharge, and max package quantity as needed

Products marked `Shipping setup pending` can still be edited and sold for local
pickup when pickup is allowed, but they cannot start a shipping checkout.

Tree shipping requires live USPS Priority Mail or Priority Mail Express rates.
If Shippo live rates are unavailable, tree shipping stays blocked and eligible
tree products can still use local pickup.

Shipping checkout now creates a saved quote before Stripe Checkout. If the cart,
address, package setup, or selected method changes, the customer must get a new
quote before payment can start.

## Deploying Shop Changes

The shop deploys from the GitHub repository through Vercel.

After code changes:

1. Run `npm run build` inside `C:\BCNPlantTracker\bcn-website`.
2. Commit and push the change.
3. Wait for Vercel to deploy.
4. Open the live shop and test one read-only path.

## Manual Test After Changes

Use this short pass before calling a shop update good:

1. Open the public shop page.
2. View a product with variants.
3. Add a variant to the cart.
4. Confirm the cart count changes.
5. Open admin and confirm products load.
6. Use catalog filters: needs photo, low stock, sold out, hidden.
7. Open Orders and confirm the order list loads.
8. Do not run a real checkout unless payment behavior was changed.
9. For shipping changes, run `npm test` and confirm the cart blocks products that still need shipping setup.
10. For quote changes, confirm shipping checkout requires a saved option before Stripe opens.

## Known Watch Items

- Webhook failures should be fixed before relying on inventory counts.
- Product photos should stay under control so the page remains fast.
- Shipping/tax rules need a real-world test before wide promotion.
- Label purchase and tracking webhooks are not enabled yet.
- The admin screen is owner-only, but Supabase policies should stay tight.

## Prompt 07 private editorial readiness — December 12, 2026

The local-only editorial workspace is `/admin/editorial`; see [the founder packet](prompt-07/README.md), [verification](prompt-07/VERIFICATION.md), and [acceptance checklist](prompt-07/FOUNDER_CHECKLIST.md). It reuses normal Shop admin authorization. Existing public articles remain static and unchanged. New private working copies and advertising requests have history, archive/restore and explicit effective-off controls. No new publication or advertising transport is enabled.

There is no safe hosted Shop test database; existing preview credentials share production services. Do not deploy this branch or migration to production or use an Academy database. Provisioning/costs, hosted migration, private deployment and later advertising activation need their separate approvals. Original operational instructions above remain historical/current Shop procedures, not permission to transact during Prompt 07. Stop for founder review; no Prompt 11.

## Prompt07 conditional acceptance and hosting proposal — December 12, 2026

The founder conditionally accepts the completed local milestone; hosted functionality and visual acceptance remain pending. See [the isolated testing proposal](prompt-07/ISOLATED_TEST_ENVIRONMENT_PROPOSAL.md). Existing Vercel Pro is verified; Supabase quotes a new standalone project at a USD10/month compute budget (USD0.01344/hour), no one-time fee, with usage/tax separate. No purchase, provisioning, migration, account setup or deployment is authorized yet. Both approved branch deployment guards are preserved. The [ESLint recommendation](prompt-07/ESLINT_RECOMMENDATION.md) identifies the missing dependencies/config without changing them. Stop for approval; no Prompt11.
