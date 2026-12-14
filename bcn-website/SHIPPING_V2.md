# Shipping v2 review

Draft only. No deployment, live migration, provider transaction or production data change. Based on codex/2-shop-advertising-readiness at 09b8068, which includes the November label repair. Keep this branch's Git deployment disabled.

## Diagnosis and flow

The old package builder treated seed_package like an ordinary parcel, defaulting the chunk size to one. It also applied Economy packet limits to tracked seed mailers. Label recovery selects one Shippo rate per package and posts one transaction per selected rate. Two planned parcels can therefore buy two labels in a single legitimate attempt. The order lock alone cannot fix that. This is a reproducible code path. No live Persimmon transaction was inspected. The base Stripe handler recorded orders and inventory without initiating label recovery.

The server builds a cart from the catalog, plans packages, validates the address, quotes Shippo and saves the quote. Checkout rebuilds and fingerprints the plan before reserving the selected option for Stripe. Tracked appears first. Economy still requires acknowledgement. The webhook saves the selected physical package. Only the winning paid order insert with matching Stripe session, address, shipping amount and successful inventory deduction can start automatic recovery. A replay or incomplete workflow stays available for manual review. Delayed payment events are outside the existing checkout.session.completed flow.

Fulfillment rechecks the saved inputs against current approved profiles and requests a fresh rate for the final shipping address. Both tracked rates must be at most 800 cents for automatic purchase. Only one physical package is supported for v2. Its order lock is therefore also the package lock. Existing shipping_label_attempts uniqueness, provider reconciliation, exact-price approval and conditional status updates protect the transaction. Confirm the earlier recovery ledger migration is present before enabling. Keep the automaticLabelPurchase switch off until approved. The Shippo token mode must match Stripe. Resolve definite failures through the Admin fresh-price approval. Reconcile unknown, partial or voided transactions with the provider before any manual action. Do not reset a pending lock to retry.

Economy postage is manual. Print the address and packing slip, check the completed mailpiece, apply postage and mark mailed without tracking. Actual cents and mailing time are stored in existing label metadata. Margin is collected shipping less postage, excluding labor and materials.

## Founder review decision

**GO for review. NO-GO for production.** There are no approved production profiles in this branch. No hosted settings, production orders, inventory, payments or purchasing flags were changed. The seed-only path requires an approved tracked package and a valid Ground Advantage quote even when Economy might be possible. Mixed plant orders remain on their existing path.

## Founder measurements and release gate

These are founder reports, not postal certification. Neither outer package has a verified load recipe yet. Keep both inactive. The founder confirms an unfolded 4 × 6 inch label fits.

| Package | Exterior inches | Tare oz | Outstanding |
| --- | --- | --- | --- |
| Padded mailer B | 9 × 7 | 1 | Loaded thickness, contents and capacity, weight and mail class |
| Small box C | 10 × 6 × 2 | 2 | Exact packet counts and variants, loaded weight and fit |
| #1 coin seed envelopes | Unmeasured | 1 oz reported | Clarify quantity weighed. These are inner envelopes, not A4 or verified outer letters. |

Ten packets in shipping packaging weighed **3 oz gross**. Do not add tare, divide into per-packet estimates, infer contents, or assign to either package until identified. For a verified exact load, set measuredOz to the complete scale reading, record each product and variant with its count and depth, and validate the outer package and limit. The planner rejects mismatches. It can use that exact weight without filling missing individual weights. A different combination needs its own measurement or a validated component profile. Verify loaded thickness, flexibility, secure containment and uniformity for Economy. Keep automatic purchasing disabled.

## Development fixtures and physical checks

Only tests/seed-fixtures.ts contains the provisional configuration. Test code injects profiles directly. The server loader rejects fixture evidence, even with simulated approval. Never promote or relabel fixture data.

| Fixture | Exterior face in inches | Tare in oz | Packet range | Test only |
| --- | --- | --- | --- | --- |
| A letter | 6.5 × 3.625 | 0.3 | 1–5 | 0.25 inch maximum loaded thickness |
| B flat | 9 × 7 | 0.6 | 4–12 | 0.75 inch maximum loaded thickness |
| Independent Shippo parcel | 9 × 7 | 1 | 1–12 | Synthetic one-inch rigid parcel to exercise successful rates |

The simulated parcel is a test assumption. The founder supplied envelope estimates only. The letter and flat limits are boundary inputs, not measured thicknesses. Small 25-seed packets use 0.15 oz and 0.03 inch per packet. Medium 100-seed packets use 0.5 oz and 0.08 inch. The model sums allowances conservatively. Actual packet spread, closures, packing material, movement, rigidity and weight must be verified. Ginkgo and Bottlebrush Buckeye remain tracked-only regardless of quantity.

A 0.25-inch letter cannot double as a tracked package in this planner. Neither can a flexible uniform flat. BCN requires separate parcel approval, a face at least 6 × 4 inches for the default label, and thickness over 0.25 inch. These are BCN safeguards. Check the actual class, shape and markings under [USPS DMM 101](https://pe.usps.com/text/dmm300/101.htm), [201 §7](https://pe.usps.com/text/dmm300/201.htm) and [283](https://pe.usps.com/text/dmm300/283.htm). A successful mock quote provides no evidence of USPS acceptance.

## Local verification

246 PR tests and 219 isolated production-baseline tests passed, zero skipped. The isolated changed-file lint run retained five Admin warnings from production. Lint, TypeScript and the production build passed using isolated configuration. The automated suite used mocks. Separate production quote-only checks returned Shippo rates for Milkweed, Catalpa and Elderberry. Ginkgo and Bottlebrush Buckeye were sold out. No live order or payment was created.

- One and five small packets selected A for Economy at 0.45 and 1.05 oz. Eight mixed small packets selected B at 1.8 oz. Twelve small packets reached 2.4 oz. Four medium packets exceeded A depth. Ten medium packets exceeded B depth.
- Two Persimmon 100 packs produced one mock parcel and one mock Shippo transaction across signed Stripe completion and replay. The Economy selection saved one A at 1.3 oz and bought no label. Address, item quantity and shipping charge mismatches held automatic purchase. The order now records Stripe shipping collected for v2.
- Tracked defaults to $6.99. Mock $5.70 postage leaves $1.29 before supplies. At $8.00 automatic purchase is permitted with all other checks satisfied and margin is −$1.01. At $8.01 checkout collects $8.01 and requires manual approval. A fresh increase to $8.01 after payment also stops purchase without charging the customer again. Economy collects $2.99 once and requires manual postage.
- Concurrent attempts, disabled purchasing, missing quotes, stale approvals, provider errors, uncertain responses, refunds, existing orders and plant regressions are covered. Admin rendering checks include package measurements, approval warnings, printing controls, tracking, actual expense, margin and mailed status. Printing and mailing have not been tested on physical hardware or a hosted database.

## Production activation checklist — pending

1. [ ] Keep BCN_SEED_PROFILES unset or [] and shipping_settings.id=default automatic_label_purchase=false during review. Confirm deployment remains disabled on codex/shipping-v2. Obtain approval before any hosted changes.
2. [ ] Physically pack, weigh and measure each supported variant and combination at the minimum, maximum and first overflow quantity. Record exterior dimensions, tare including packing material, total weight, retained packet depth and usable footprint. Validate A and B ranges, secure contents, uniformity, flexibility, actual letter/flat class and postage with USPS. Test a separate tracked parcel with a printed unfolded 4 × 6 label.
3. [ ] Create fresh server-side BCN_SEED_PROFILES JSON using the Profile type in lib/shipping/seed-v2.ts. Each profile needs code A/B/C, mailClass letter/flat/parcel, minimum, capacity, flatCapacity, length, width, thickness in inches, tare and limit in ounces. Use true flexible and uniform only after testing Economy. For each packets entry supply id, variant key (empty string for no variant), depth including protective material, weightOz or verified catalog packet weight, and economy permission. For C use parcel only, measuredOz and exact count for every entry. Set approved=true and evidence="verified" only for physically signed-off profiles. Verify a distinct parcel covers every allowed cart. Configure actual-rate overflow by setting flatCapacity below physical capacity. Missing single-package fit requires review.
4. [ ] Confirm the target database has supabase/migrations/20261128093000_shipping_label_recovery.sql, restricted grants, RLS, shipping_label_one_active_attempt, unique Stripe session IDs and idempotent inventory deduction. Resolve gaps under separate migration approval.
5. [ ] In isolated staging verify sender address, phone and email, SHIPPO_LABEL_FILE_TYPE=PDF_4x6, matching test credentials and Stripe webhook signature verification. Check shipping_settings default row for shippo_enabled=true, live_rates_maintenance_mode=false, ground_advantage_enabled=true, usps_ground_advantage in allowed_usps_service_levels and economy_seed_mail_enabled only after physical approval. Keep automatic purchasing disabled.
6. [ ] Obtain representative near and distant quotes for weighed packages. Confirm margin tolerance, including the $8 boundary, and confirm actual Economy postage. Rerun npm test, npm run lint, tsc --noEmit and npm run build. Verify a staging checkout, no-tracking acknowledgement, address and slip printouts, mailed status, ledger, tracking and hold resolution. Use mocks for purchases and replays.
7. [ ] Obtain founder approval for the reviewed commit, profiles, prices, merge and production deployment. Verify live Stripe signing secret, Shippo token and shippo_mode match the target environment without logging credentials. Release with automatic_label_purchase=false and verify checkout options and holds without spending money.
8. [ ] Only after separate founder authorization enable automatic_label_purchase. Monitor the first authorized order for one package, one transaction, tracking and margin. On any discrepancy disable the switch immediately, reconcile Shippo history and preserve attempt locks. Clear profiles to block new seed checkout if needed. Never automatically re-buy, void or refund.

## Remaining limitations

The founder measurements above do not yet establish class eligibility, package coverage or profitability. The planner supports one physical package for seed-only checkout. It does not split excess quantities across boxes. Delayed payment completions, interrupted fulfillment and ambiguous purchases require owner review. The signed webhook tests use in-memory order storage and mocked Stripe retrieval and Shippo operations. They do not prove hosted integration readiness.
