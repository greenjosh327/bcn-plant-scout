# Shop capability and infrastructure audit

December 12, 2026. Repository implementation, read-only provider inventory and isolated local tests are separate evidence classes. Existing capability does not imply a newly executed live transaction.

## Infrastructure

| Item | Verified value |
| --- | --- |
| Repository | https://github.com/greenjosh327/bcn-plant-scout |
| Original checkout | `C:\BCNPlantTracker`; Shop at `bcn-website` |
| Isolated checkout | `C:\Users\green\.codex\worktrees\prompt07\bcn-plant-scout` |
| Development branch / issue | `codex/2-shop-advertising-readiness`; Issue #2 |
| Actual production baseline | `ad9476eda3bacd5a41e7832adaf75aee05e5e413`, `release/archive-plant-scout-giveaway` |
| Existing live Vercel deployment | `dpl_8KpjgkhUGQTWfodKBwR2bLzFSKHx`, READY, production |
| Shop Vercel project | `prj_1ZwvoLMEknrjxS60R8ZwGYZygKft`, `bcn-plant-scout-xfpn` |
| Team | `team_OzxbCF2PLpqfHA8EfDp269y7` |
| Shared Shop/Scout production database | `hjcskfmssgpdgrhhqzvk` |
| Separate Scout Vercel project | `prj_mXXkLrpHxOcVUVPX9Q6HSmgmwKCC` |
| Hosted isolated Shop environment | Unavailable; current preview configuration shares production services |
| Local disposable database | `bcn-shop-prompt07`, API `127.0.0.1:57721`, DB port 57722 |

The original checkout contains unrelated pending commerce/shipping work. This branch starts from the verified deployment commit, not that dirty tree. Existing remote main, shipping branches and archived-giveaway release branches are preserved. No production settings, credentials, account roles, hosted schema or provider integrations were changed.

## Existing capabilities

| Area | Existing implementation / current finding | Verification limit |
| --- | --- | --- |
| Homepage/catalog | Separate Shop origin, category filtering, actual catalog data and available inventory | Read-only catalog plus regression checks; no merchandise changes |
| Product details | Stable product URLs, variants, images, structured offers and availability | Existing tests; no new prices/options |
| Cart/checkout | Browser cart, shipping quote validation, Stripe Checkout and webhook order flow | Regression only; no real checkout/payment or provider mutations |
| Customer accounts/order history | Shop purchases are not a new customer learning/account portal | No customer-account feature added; do not imply Academy account reuse |
| Orders/inventory | Existing admin catalog/order tools and ledger handling | Read-only aggregate preservation; no fulfillment or stock writes |
| Articles/guides | Three retained static educational articles with sections, images, source links and article views | Public body and identifiers untouched |
| SEO | Origin-aware metadata, structured product data, robots/sitemap and Merchant XML feed | Existing tests and unchanged source files; no indexing claim |
| Merchant Center | Existing feed code/integration retained | Current provider approval/performance not audited or changed |
| Admin | Existing Supabase session and server `bcn_admins` guard | Reused without authentication architecture changes |
| Privacy/terms/shipping/returns | Existing published Shop policy pages; prior publication approval recorded in source | New advertising disclosures remain unpublished proposals |
| Cookie/consent | Existing storage disclosures and Google tracking; no verified certified CMP deployment | Regional/legal gap; new advertising blocked |
| Plant Scout | Separate site/project sharing production database services | No new Scout behavior or ads; no subscription transaction test |
| Etsy | Retired-integration production baseline preserved | No restoration or change to legacy integration |

## Article system

Existing `lib/articles.ts` remains the public source. New private records do not replace the renderer or directory. Private copies preserve source slug and retained wording; author/category assignments still require editorial review rather than invented attribution.

| Capability | Result |
| --- | --- |
| Title, slug, summary, plain-text body, image/alt, author, dates | Private working fields implemented with bounded validation |
| Categories/tags | Fifteen requested categories; tags editable |
| Sources | Labeled HTTPS references, private preview links |
| Related products | Canonical active catalog read, checked IDs, unavailable/unknown handling |
| SEO title/description | Private editable fields; not published metadata |
| Draft/private preview | Implemented; no public route reads draft table |
| Published status | Three existing public articles identified separately; no new publish capability |
| Advertising opt-out | Default excluded, per-article review request only |
| Archive/restore/history | Guarded RPC, append-only revisions, optimistic version check |
| Featured-image upload | Existing public image references supported; no new uploader/storage bucket |
| Source/rights review | Founder/editorial gate; no automatic content approval |

Proposed migration `20261212095327_shop_editorial_readiness.sql` was generated with the Supabase CLI and applied only locally. It creates two RLS-protected tables and one guarded revision function. Existing authenticated admin reads are permitted; direct client writes/deletes and ordinary-user private reads are denied. There is no hosted migration approval or execution.

## Analytics

| Metric | Existing support | Prompt 07 status |
| --- | --- | --- |
| Page/product views | Existing first-party events and Google tag | Preserved outside private editorial route |
| Add to cart / begin checkout / purchases | Existing event model and commerce flow | Preserved, regression checked; no real transactions |
| Conversion / referrers / campaign tags | Existing session/visitor IDs and referrer/UTM data | No current business performance claimed |
| Article views | Existing article-view endpoint | Retained; does not establish advertising-eligible views |
| Merchant reporting | Existing feed; external provider reporting separate | Current approvals/reporting unavailable in this assignment |
| Article-to-product click / assisted purchase attribution | Not separately implemented/verified | Future consent-aware measurement proposal only |
| Advertising impressions / revenue | No connected AdSense serving/reporting | Unavailable, not zero actual revenue |

New `/admin/editorial` is excluded from the existing tracking boundary so private working text is not added to commerce analytics. Other pages retain their existing analytics. No new script, tracking provider, cookie or event collection is introduced. Before activation, agree event definitions, consent state, retention, access, attribution window and reporting separation. The calculator's assumptions must never populate financial or order records.
