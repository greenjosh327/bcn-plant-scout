# Shipping label diagnosis and recovery — November 28, 2026

## Diagnosis before production repair

Verified deployed source: commit f207fc2, deployment dpl_GbQNfeiP5SnHNpqZfbMeeFyUPW3K.
An affected paid shipping order has an ERROR provider transaction but no label URL
or tracking number. Inventory is already deducted. Payment and stock must stay intact.

`lib/shipping/shippo-provider.ts` constructs the sender. A saved database address
completely replaces the environment address. Its email and phone were empty, and
neither sender contact variable existed in production. Postal/name/company fields
were populated. The old completeness check validated postal fields only. The API
payload omitted empty email/phone, so quoting could succeed while buying failed.

The issue can affect any tracked Shippo order using this sender configuration.
Manual untracked letter orders do not need Shippo labels. The private audit records
the affected orders and provider billing checks without publishing customer data.

The old `hasPurchasedShippingLabels` treated any transaction ID as success. Shippo
ERROR transactions also have IDs, so the admin wrongly hid retry controls.

## Repair and configuration

- Merge missing saved-address contacts with configured sender environment values.
- Email uses saved email, SHIP_FROM_EMAIL / BCN_SHIP_FROM_EMAIL, then the existing
  configured BCN order-support email. Phone must be provided in saved settings or
  SHIP_FROM_PHONE / BCN_SHIP_FROM_PHONE. Do not put credentials or private contact
  values in source control.
- Validate postal fields, name/company, email and phone before provider writes.
- Admin errors identify missing configuration fields without logging addresses,
  customer details, credentials or raw provider errors.
- Create an owner/service-only RLS-protected shipping_label_attempts ledger with
  one active attempt per order. It contains rate approval, receipt history and
  durable locks, without copying recipient addresses into proposals.
- Before preparing or purchasing, reconcile saved transactions and paginated
  provider history, including rate IDs from previous recovery proposals.
- Only an explicitly failed provider transaction can be retried automatically.
  Successful/partial purchases, pending outcomes and unknown requests block spending.
- Always create a fresh equivalent USPS service quote from the saved package plan.
  Do not alter the original customer shipping quote, payment, stock or order items.
- Bind approval to an exact USD cost, rate IDs, expiry, sender/destination/package
  fingerprint and one durable purchase lock. Never automatically retry a label POST.
- Retain old ERROR transaction IDs and receipts alongside new receipts.
- A timeout or unsuccessful receipt save quarantines the attempt as unknown.
  Resolve its Shippo records manually before unlocking it. Never delete that lock
  merely to try again.

## Recovery procedure

1. Verify no successful/partial/pending provider purchase exists for this order.
2. Fix the saved sender contacts while preserving the existing postal address.
3. Apply the additive ledger migration and deploy only the scoped website changes.
4. In Orders, select Retry Shipping Label. Preparation validates configuration,
   inspects the old shipment sender and obtains fresh USPS Ground Advantage rates.
5. Review the displayed postage cost. Cancel the purchase prompt until the owner
   explicitly approves that live amount. Preparation alone purchases no label.
6. After approval, the guarded POST buys once and saves the label URL and tracking.
   Print Shipping Label opens the resulting PDF. If an old successful label is
   found, it is recovered instead of purchasing another one.

No Stripe, inventory, Etsy, Merchant feed, Scout or checkout code is modified.

## Deployment and rollback

Baseline is the verified production commit, not the owner's dirty checkout.
Preserve a restricted database snapshot before applying the additive migration or
changing sender settings. Recheck all existing order/payment and inventory values.

Deploy the website only. No Scout or native-app release is needed. Ensure the
service role can read/write the recovery ledger; browser roles must have no access.
Keep automatic label purchasing disabled.

Rollback application code to dpl_GbQNfeiP5SnHNpqZfbMeeFyUPW3K if necessary. Retain
the ledger and its RLS/history, particularly unknown or purchased attempts. Do not
drop attempts or reset financial/inventory records. Keep valid sender contacts;
restoring the broken empty contacts would recreate the original failure. Production
backup and exact release/test receipts are maintained in the external task report.
