# Shipping v2 review

Draft only. No deployment, live migration, provider transaction or production data change. Based on codex/2-shop-advertising-readiness at 09b8068, which includes the November label repair. Keep this branch's Git deployment disabled.

## Diagnosis and flow

The old package builder treated seed_package like an ordinary parcel, defaulting the chunk size to one. It also applied Economy packet limits to tracked seed mailers. Label recovery selects one Shippo rate per package and posts one transaction per selected rate. Two planned parcels can therefore buy two labels in a single legitimate attempt. The order lock alone cannot fix that. This is a reproducible code path. No live Persimmon transaction was inspected. The base Stripe handler recorded orders and inventory without initiating label recovery.

The server builds a cart from the catalog, plans packages, validates the address, quotes Shippo and saves the quote. Checkout rebuilds and fingerprints the plan before reserving the selected option for Stripe. Tracked appears first. Economy still requires acknowledgement. The webhook saves the selected physical package. Only the winning paid order insert with matching Stripe session, address, shipping amount and successful inventory deduction can start automatic recovery. A replay or incomplete workflow stays available for manual review. Delayed payment events are outside the existing checkout.session.completed flow.

Fulfillment rechecks the saved inputs against current approved profiles and requests a fresh rate for the final shipping address. Both tracked rates must be at most 800 cents for automatic purchase. Only one physical package is supported for v2. Its order lock is therefore also the package lock. Existing shipping_label_attempts uniqueness, provider reconciliation, exact-price approval and conditional status updates protect the transaction. Confirm the earlier recovery ledger migration is present before enabling. Keep the automaticLabelPurchase switch off until approved. The Shippo token mode must match Stripe. Resolve definite failures through the Admin fresh-price approval. Reconcile unknown, partial or voided transactions with the provider before any manual action. Do not reset a pending lock to retry.

Economy postage is manual. Print the address and packing slip, check the completed mailpiece, apply postage and mark mailed without tracking. Actual cents and mailing time are stored in existing label metadata. Margin is collected shipping less postage, excluding labor and materials.

## Owner measurements required before activation

No profiles ship preapproved. Missing data blocks seed-only checkout. Configure the server variable BCN_SEED_PROFILES as a JSON array following Profile in lib/shipping/seed-v2.ts. Entry and selection of boxes are configuration based. No new hosted schema is required. Use physical tests for every allowed variant and combination. Do not copy synthetic test values.

- A needs actual exterior length, width, loaded thickness, tare and maximum weight. Test 1–5 packets.
- B needs confirmation of the 9 by 7 inch envelope, loaded thickness, tare and maximum weight. Test 4–12 packets. A takes precedence when it fits.
- C requires each actual reused box's length, width, thickness, tare, limit, measuredOz and exact packet counts. Tracked only. Configure larger verified boxes for overflow. If no single approved package fits, request packing review. The planner never fabricates split parcels.
- Set code, approved, physical capacity and flatCapacity. The latter is the maximum packet count for flat pricing. Set it below physical capacity for actual-rate overflow. All lengths are inches and weights ounces. For each packets entry record product id, variant key (empty string for no variant), depth allowance including protective material, weightOz or verified catalog packet weight, and economy eligibility. Confirm footprint, secure containment and compatible stacking before approving a profile. Confirm weights for Milkweed 25, Persimmon 100 and all other variants. No live weight audit was performed.
- For Economy set mailClass to letter or flat and verify flexible and uniform for the whole filled profile. Check USPS DMM 101 at https://pe.usps.com/text/dmm300/101.htm and confirm postage with USPS. Ginkgo and Bottlebrush Buckeye are excluded. Verify an approved Ground Advantage package is also available.

## Verification

Local lint, type checking, 239 tests and production build passed with synthetic configuration. Mocked checkout at 570 cents returns 699 tracked and 299 Economy, with 129 cents tracked margin. At 800 cents tracked margin is negative 101 cents. At 801 cents checkout collects 801 and requires approval. No destination sample or real Economy postage quote was obtained. Validate representative destinations and weighed mailpieces before judging profitability. Replays and concurrency were exercised at the purchase handler, without sending a real Stripe webhook. Founder approval is required before release.
