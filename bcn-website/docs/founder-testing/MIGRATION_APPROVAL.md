# Exact isolated migration approval package

**Pending founder approval. Target only dcpzupvqqzacviwgydsg, never production or Academy.**

[Machine-readable order and SHA-256 manifest](migration-manifest.json). Filenames were generated with official Supabase CLI2.109.1. Hash the actual checked-out bytes and compare the manifest before execution; line-ending conversion must be resolved and reapproved if bytes differ.

| Order | SQL | SHA-256 |
|---|---|---|
| 1 | [20261212110151_founder_testing_catalog.sql](../../founder-testing-db/supabase/migrations/20261212110151_founder_testing_catalog.sql) | `4b10798222cf384400757a9d0bd01fa9401aeb7e0b48cf004bdfba5a13afbaa2` |
| 2 | [20261212110153_founder_testing_editorial.sql](../../founder-testing-db/supabase/migrations/20261212110153_founder_testing_editorial.sql) | `7ec55944619bffc40c7c12554836da57f9bb03948ae9d409003896f3ff79494f` |
| 3 | [20261212110224_founder_testing_fixtures.sql](../../founder-testing-db/supabase/migrations/20261212110224_founder_testing_fixtures.sql) | `66cde737adaa4ad801bd01e5fd798d314e59697418a15149431d0040b02fd6ad` |

1. Catalog foundation retains the canonical catalog schema with only necessary compatibility fields and bundle links. Removes its public-read projection, enables RLS on all five catalog/membership tables, authenticated SELECT only with owner predicates; normal users cannot self-enroll. Server role retains access for existing server paths. The legacy owner-insert example is a comment only.
2. Private editorial tables/history and guarded versioned change RPC reuse retained source. Draft/archive only; no publication function.
3. Exactly two visibly fictional products and one fictional variant. No real products, inventory, orders, addresses, payment/shipping records, users, administrator memberships or article drafts are copied.

Expected hosted result: seven application tables, two products, one variant, zero Auth users/admins/editorial records/history. Test IDs are test-product-available, test-product-unavailable, variant92000000-0000-4000-8000-000000000001. The local tests create disposable identities inside rolled-back transactions only. Founder membership is a separate workflow.

## Preflight and execution after approval

Confirm project name/ref/org and healthy state; inspect current public schema and migration history. Empty public application schema and zero Auth users were verified at preparation. If history/schema changed, stop and reconcile, never reset/repair/include-all. Re-run clean disposable-local replay and 36 pgTAP tests if SQL changes; local schema lint must pass. Check hashes against approved commit. Execute the three exact files once in order only after approval, recording provider migration versions and source hashes; hosted reset and down migrations are prohibited. Read back table definitions, grants, RLS, guarded function, counts and history. Do not install test fixture identities from pgTAP.

## Rollback / recovery

Before hosted application, save a schema/history baseline (currently no application data) and confirm available project backup/recovery options in the provider. Do not assume a fresh project already has a usable scheduled backup. Failed transactional migration must be inspected before retry; no blind reapplication. Prefer a reviewed forward fix with separate approval. Application rollback selects the last verified test Preview; it does not reverse schema. Freeze test writes and preserve drafts/history before any approved data recovery. Fictional product deactivation/archive can be prepared for approval; no automatic deletes, DROP, truncate, hosted reset, project deletion or restore is authorized. Production is never a rollback target.
