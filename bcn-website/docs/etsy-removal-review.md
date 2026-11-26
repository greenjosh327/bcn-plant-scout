# Etsy retirement: owner review

Implemented on local development branch `dev/remove-etsy-20261125` for `greenjosh327/bcn-plant-scout`. No production deployment or retirement migration has run. No request was sent to Etsy. The only production write from this task was creating and supplementing an owner-only rollback backup.

## Changes prepared

- Removed the Etsy admin page, ten API routes, three admin components, fourteen integration library modules, OAuth connections, inventory proposals/writes, mapping controls, order import/sync controls, and the obsolete CSV importer and integration tests.
- Removed Etsy navigation from Shop Admin, Plant Scout's shop links, the dashboard, and its support page. BCN analytics and all other admin sections remain.
- Removed six Etsy settings from the environment template and current setup instructions. No Etsy-specific npm package existed to uninstall.
- Moved the shared AES-256-GCM credential envelope to `lib/security/sealed-secrets.ts`. Google API and Merchant clients retain the same encryption format and their independent keys; no credential rotation or reauthorization is required by this code change.
- Added authorized product dependency inspection, guarded deletion, and Archive / Hide Product. Existing create/edit, variants, photos, stock calculations, collections, shipping, payments, accounts, feeds, analytics, subscriptions, and giveaway code are retained.

The full file list and baseline/result SHA-256 hashes are in the companion review directory's `task-manifest.json`. The task-only patch is `task-only.patch`. This worktree deliberately inherited the owner's uncommitted working state, including existing shipping and Merchant work. Its diff against `main` contains unrelated work: do not deploy or merge that whole diff. The task patch is compared against the preserved working-state baseline and passes `git apply --check` against the original checkout.

## Database audit and backup

Production project: `hjcskfmssgpdgrhhqzvk`.

Ten integration tables were found: `etsy_connections`, `etsy_inventory_change_items`, `etsy_inventory_change_sets`, `etsy_listing_mappings`, `etsy_one_time_draft_operations`, `etsy_order_sync_runs`, `etsy_order_sync_state`, `etsy_receipts`, `etsy_transactions`, and `etsy_variation_mappings`.

Five routines were found: `process_etsy_order_receipt`, `initialize_etsy_order_sync_baseline`, `begin_etsy_order_sync`, `finish_etsy_order_sync`, and `fail_etsy_order_sync`. The metadata audit includes their complete definitions, all associated constraints, triggers, and table/sequence grants. No Etsy views, Supabase cron/net extension, or Etsy Edge Function was found. The only Edge Function is `delete-account`; the Vercel cron is the unrelated challenge preview cleanup. No matching Windows scheduled task was found. Unmanaged external schedulers or callers outside these audited surfaces cannot be ruled out; retired URLs return 404 after deployment.

The production schema `bcn_etsy_backup_20261125` holds copies of all ten integration tables plus products, variants, image associations, bundle components, orders, order items, and inventory ledger. Its metadata table contains 279 definitions/grant rows. Public, anonymous, authenticated, and service-role schema/table access is revoked; backup tables have RLS enabled. Encrypted credential fields remain encrypted and were never exported to the review files. Customer rows remain inside the restricted database. This is a same-project rollback snapshot, not an off-site disaster-recovery backup.

Integration backup row counts: connections 1; listing mappings 11; variation mappings 12; inventory change sets 6; change items 106; one-time operations 2; receipts, transactions, order sync state and runs 0 each. Their live records matched the backup during verification.

## Counts and concurrent production changes

| Measure | Initial backup | Later read during development |
|---|---:|---:|
| Products | 63 | 55 |
| Variants | 96 | 88 |
| Photo associations | 189 | 179 |
| Orders | 8 | 8 |
| Order items | 8 | 8 |
| Inventory ledger rows | 19 | 19 |
| Bundle component links | 14 | 14 |
| Sum of product inventory fields | 809 | 927 |
| Sum of variant inventory fields | 547 | 535 |

These are two production observations, **not** the before/after result of applying the retirement migration. Outside this task, stock was changed on five products, photos were added, and eight products were subsequently deleted. One intermediate stock sum was 939, before the deletions. Neither stock sum is an assertion about physical seeds: product inventory and variant inventory have different units and must not be added together.

The eight removed IDs observed were cherry tomato plants, cilantro starts, two crabapple assortment records, Adams crabapple seeds, flowering dogwood seeds, witch hazel seeds, and wild grape seeds. Exact IDs and stock deltas can be read from the secure original snapshot and current production records. No attempt was made to reverse this concurrent activity.

Moonseed Duo (`prod_moonseed-duo-seed-bundle`) remains present, inactive, inventory zero. It was never deleted in production. Orders, order items, ledger, bundle links, variants, and integration records matched their backup at the first comparison; later variant/product/image changes are explicitly recorded above. A fresh backup and dependency audit are mandatory immediately before any approved production change.

## Pending migration

`supabase/migrations/20261125233416_retire_etsy_and_protect_product_deletion.sql` is a single transaction with a five-second lock timeout and sixty-second statement timeout. It requires the original backup metadata, aborts on unexpected public dependents, removes the five sync routines, and moves the ten tables and their owned sequences to owner-only `bcn_etsy_archive`. It removes their noninternal triggers and thirteen explicitly named foreign keys to the live catalog, ledger, and auth users. Internal historical relationships, IDs, financial rows, and record values are retained. No `DROP ... CASCADE` is used.

All archive schema/table/sequence access is revoked from application roles and RLS remains enabled. No archive table is an application dependency. The migration replaces only the exact obsolete operational-note fragments audited in Spicebush and Kentucky Coffeetree, retaining plant facts and planting-only warnings. It does not alter SKU, price, stock, active state, photo data, allocations, or order history. Historical stock adjustments are not reversed or released into BCN availability.

The new service-only dependency function checks direct and variant-linked orders, inventory ledger history including bundle history, and use as another bundle's component. The database trigger rechecks permanent deletion; direct browser-role DELETE permission is removed. Existing RLS policies and authentication are not relaxed. The API independently validates the bearer session against Supabase Auth and `bcn_admins`, requires exact product confirmation, and fails closed if the migration is absent. Blocked products can be archived by changing only `active=false`.

Eligible product deletion removes its own variant/photo associations through existing scoped foreign keys. Deleting a bundle removes its own composition links, preserves component products, and retains stored photo files to avoid breaking reused assets. Orders and inventory history block deletion instead of losing their product references. Analytics rows remain under the existing SET NULL behavior.

## Configuration retirement

Verified production Vercel project: `bcn-plant-scout-xfpn`, ID `prj_1ZwvoLMEknrjxS60R8ZwGYZygKft`, team `team_OzxbCF2PLpqfHA8EfDp269y7`.

Remove these obsolete production variables only during the approved coordinated release: `ETSY_API_KEY`, `ETSY_SHARED_SECRET`, `ETSY_REDIRECT_URI`, `ETSY_TOKEN_ENCRYPTION_KEY`, `ETSY_INVENTORY_WRITES_ENABLED`, `ETSY_ORDER_SYNC_ENABLED`. Their values were not read or printed. They are still deployed today, because deployment/configuration changes are pending owner approval. Preserve independent Google encryption keys, Stripe, Shippo, Supabase, and other settings. Keep any rollback credential material in owner-controlled secret storage for the rollback window. Do not revoke or modify the Etsy account through its API.

## Verification

- Website `npm test`: 277 tests pass, including new authorization/fail-closed/archive/delete coverage, encryption compatibility, source/network boundary checks, and an isolated PostgreSQL retirement/rollback test.
- Isolated PGlite/PostgreSQL applies the actual migration; reproduces the original Moonseed foreign-key error first; verifies mapping retirement, order/stock preservation, independent creation/editing, protected orders/ledger/component/variant-only history, role permissions, photo association preservation, and component-safe bundle deletion; then rolls back. Production Moonseed is untouched. This is a controlled schema fixture, not a restored full production database.
- Website TypeScript check and Plant Scout `npm run typecheck`: pass.
- Website Next.js production build and dashboard Vite production build: pass.
- Google Merchant Python tests: 10 pass; reporting authorization tests: 5 pass, using the existing Google Ads virtual environment. The system Python lacked their cryptography dependency; no production configuration was changed to run them.
- `npm run lint` was executed and failed at the existing interactive ESLint setup prompt. No ESLint configuration/dependency is present. The production build succeeds, but a configured lint check is still a release gap; it is not counted as passing.
- Local production-server GETs: homepage, shop, cart, shipping, admin return 200; retired admin/API URLs return 404. Only public Supabase configuration was supplied locally. The local Merchant feed returns its intentional 503 without server credentials; existing feed tests pass. No private production keys were copied into the development worktree.
- Read-only production HEAD requests: homepage, shop, Merchant feed, and two representative public product photographs return 200. These confirm the current deployed site remains available; they do not constitute deployment verification of this branch.
- Existing shipping, USPS Ground Advantage, pickup, cart, checkout, bundle/pack accounting, Merchant feed, auth and other regression suites pass. No live payment, label purchase, production product deletion, Etsy request, or deployment was performed. Device subscription purchase and live checkout completion remain post-approval smoke checks.

## Retained references

Historical SQL migrations, imported catalog provenance (`source: "etsy"`), old audit/release manifests, archived receipts/transaction history, the historical `etsy_sale` ledger reason, and removal/rollback tests/docs remain intentionally. They do not initiate network calls or synchronize stock. They preserve reproducibility and financial provenance. No runtime Etsy client, route, navigation, configuration lookup, or background task remains in the prepared application code. Old documentation snapshots and importer summaries are historical evidence, not current operational instructions.

## Rollback and approval gate

1. Review `task-only.patch`, its SHA-256 manifest, migration, rollback SQL, and this report. Reconcile the owner's unrelated working changes into the intended release baseline; do not deploy a broad dirty checkout.
2. Before approval/execution, repeat the dependency/role/count audit against current production, resolve the lint gap according to the release policy, and test the release against a complete staging copy if available. Catalog activity during this run makes the original count snapshot stale.
3. Once the owner approves a coordinated production window, pause catalog/inventory writes and any old integration callers. Use `supabase/backup/etsy_retirement_snapshot.sql` with a **new timestamped schema name throughout** to create an additional immutable snapshot. Keep `bcn_etsy_backup_20261125.schema_metadata` for this rollback script. If definitions have drifted, revise/retest both migration and rollback before proceeding.
4. Deploy the approved application revision first. Deletion fails closed until the migration exists, while archive remains available. Ensure old deployments/callers cannot keep sync endpoints running. Apply only the reviewed retirement migration; never bulk-push unrelated pending migrations from this worktree. Remove the six obsolete deployed settings after preserving rollback material privately.
5. Before resuming writes, verify count/row fingerprints, all archive/RPC privileges, product notes, authorized and unauthorized admin paths, Moonseed dependency inspection (do not delete it), photo URLs, pack/bundle availability, shipping/pickup, checkout in the intended test mode, Merchant XML, accounts, giveaway, Scout, and subscriptions. Confirm retired routes return 404 and no logs show Etsy calls.
6. For immediate rollback, keep writes paused and execute `supabase/rollback/retire_etsy_and_protect_product_deletion.sql` with owner privileges. It moves the original tables/sequences back, restores saved constraints, routines, triggers and grants, removes the deletion guard, and reverses only the exact note substitutions. Restore the prior application/configuration revision only after database rollback. Do not replay a stale inventory or order snapshot.
7. If products or variants have been deleted after retirement, restoring the original mapping foreign keys may fail. The rollback transaction will abort rather than discard records. Reconcile historical references deliberately before retrying; never use CASCADE or blindly recreate stock from backup. Retain the restricted backups/archive until a separate retention decision.

Readiness: development implementation and regression verification are complete. Production retirement/deployment remain unapproved and unperformed. Release readiness is conditional on the lint gap, reconciliation of concurrent production changes, a fresh backup/audit, and owner approval of the coordinated migration and deployment.
