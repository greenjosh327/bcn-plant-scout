# Shipping v2 review

Draft only. No deployment, live migration, provider transaction or production data change. Based on codex/2-shop-advertising-readiness at 09b8068, which includes the November label repair. Keep this branch's Git deployment disabled.

## Diagnosis and flow

The old package builder treated seed_package like an ordinary parcel, defaulting the chunk size to one. It also applied Economy packet limits to tracked seed mailers. Label recovery selects one Shippo rate per package and posts one transaction per selected rate. Two planned parcels can therefore buy two labels in a single legitimate attempt. The order lock alone cannot fix that. This is a reproducible code path. No live Persimmon transaction was inspected. The base Stripe handler recorded orders and inventory without initiating label recovery.

The server builds a cart from the catalog, plans packages, validates the address, quotes Shippo and saves the quote. Checkout rebuilds and fingerprints the plan before reserving the selected option for Stripe. Tracked appears first. Economy still requires acknowledgement. The webhook saves the selected physical package. Only the winning paid order insert with matching Stripe session, address, shipping amount and successful inventory deduction can start automatic recovery. A replay or incomplete workflow stays available for manual review. Delayed payment events are outside the existing checkout.session.completed flow.

Fulfillment rechecks the saved inputs against current approved profiles and requests a fresh rate for the final shipping address. Both tracked rates must be at most 800 cents for automatic purchase. Only one physical package is supported for v2. Its order lock is therefore also the package lock. Existing shipping_label_attempts uniqueness, provider reconciliation, exact-price approval and conditional status updates protect the transaction. Confirm the earlier recovery ledger migration is present before enabling. Keep the automaticLabelPurchase switch off until approved. The Shippo token mode must match Stripe. Resolve definite failures through the Admin fresh-price approval. Reconcile unknown, partial or voided transactions with the provider before any manual action. Do not reset a pending lock to retry.

Economy postage is manual. Print the address and packing slip, check the completed mailpiece, apply postage and mark mailed without tracking. Actual cents and mailing time are stored in existing label metadata. Margin is collected shipping less postage, excluding labor and materials.

## Founder-authorized release

Standard packets are restricted to reviewed product/variant pairs in standardSeedPlan and 1–10 packets in total. The shipping server activates this plan for the Shop database. Set BCN_STANDARD_SEEDS=off and leave BCN_SEED_PROFILES unset to restore the legacy planner on the next deployment. Automatic label buying remains disabled. Weight-limit quotes also have an independent auto-purchase prohibition.

- Economy uses a 9 × 7 padded mailer, 1 oz tare, up to ½ inch sealed and 5 oz total. The founder confirmed flexibility, secured contents and thickness variation within ¼ inch. Recheck each finished piece against USPS DMM 101. The #1 coin envelopes are internal packaging. No individual weights were inferred. Ten packets weighed 3 oz including packaging in one sample. Exact gross readings never receive additional tare.
- Tracked uses a 10 × 6 × 2 box, 2 oz tare, rated to the confirmed 16 oz gross limit with an unfolded 4 × 6 label. This is a checkout rate ceiling, not a scale reading. Admin must supply the actual sealed weight to get a fresh quote for manual approval. Changing weight invalidates the earlier approval. Check the package before mailing.
- Tracked defaults to $6.99 when the box quote is at most $8. Higher rates use the live 1 lb box rate. Economy is $2.99 with acknowledgment. Unreviewed, bulky and excess seed loads use legacy carrier quotes with a manual review warning, no Economy or automatic purchase. No quote means review. Nonseed orders retain existing behavior.
- Confirmed measurements are owner reports, not independent USPS certification. Monitor checkout, especially rates above $8 and inventory-based exclusions. Roll back to Shop deployment dpl_8KpjgkhUGQTWfodKBwR2bLzFSKHx if needed.
