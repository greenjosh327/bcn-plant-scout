# Verification and commerce preservation

December 12, 2026. Local production-mode Next.js 15.5.20 build, isolated database and fictional accounts only. No hosted implementation test is represented as passed.

| Check | Current result | Scope |
| --- | --- | --- |
| Full application regression | **230 passed, 0 failed**, 9 suites | Includes 25 new editorial/model tests; do not add these counts together |
| Local Auth/HTTP API | **28 passed** | `local-api-results.json`; normal owner/ordinary sign-in, API/table/RPC denials, revisions, conflict, lifecycle, product IDs, requested vs effective state |
| Local database assertions | **24 passed**, transaction rolled back | `tests/editorial-database.sql`; no hosted execution |
| Local database lint | Passed, no schema errors | Verified project `bcn-shop-prompt07`, API port 57721 |
| TypeScript | Passed, `tsc --noEmit` | Final application build |
| Optimized production build | Passed | Local environment only; not a production deployment |
| Changed-file ESLint | Passed, no warnings | Ten changed/new TypeScript files; existing ESLint 9.39.2/parser/hooks tools, supplemental rules |
| Repository `npm run lint` | **Blocked by existing missing ESLint setup** | Existing `next lint` asks to configure; package has no ESLint dependency/config. Not reported as a full-project lint pass |
| Public GET smoke | Six responses **200**, no ad-serving script found in response HTML | `public-readonly-smoke.json`; no cart writes, checkout submission or payment |
| Protected source diff | Unchanged | Public articles, product/checkout/payment code, feed, sitemap/robots and policies |

Local API verification restores every advertising request off and archives its temporary fictional article. No genuine founder/customer record is used. The fictional users exist only in disposable local Auth. Screenshots of an archived draft's private working preview do not publish or restore it.

## Browser evidence

Normal existing Shop admin sign-in succeeded with the local fictional admin. Refresh and a newly opened tab resumed that session. Article working fields, revision history, archive confirmation and saved status were observed. Temporary article ended archived; disabled save and restore control were visible. API tests separately exercised restore and historical payload restoration.

| Workflow | Observed result |
| --- | --- |
| No advertising sample | 0 neutral placeholders |
| One-placement sample | 1 neutral placeholder |
| Long/multiple sample | 3 neutral placeholders |
| Actual product relationship | Common Milkweed catalog ID linked to existing product URL; no fictional price/stock |
| Revenue defaults | $48 monthly ads, $576 annual, 10 projected orders, $300 revenue, $120 gross profit, $168 combined |
| Invalid revenue input | Negative page views displayed validation; reset restored defaults |
| Keyboard | Enter activated Revenue planning; labeled native form controls and button states present |
| Release state | Requested off; effective disabled; Auto ads disabled; 0 active placements |
| Script isolation | No AdSense/DoubleClick/Google tag script element on directly opened private workspace |

| Viewport | Document scroll width | Horizontal overflow |
| --- | ---: | --- |
| 1440 | 1425 | None observed |
| 768 | 753 | None observed |
| 390 | 375 | None observed |
| 320 | 305 | None observed |

The 15-pixel difference is the browser scrollbar. Desktop/mobile screenshot files are in `evidence/`. These are ordinary development accessibility checks, not WCAG certification or a screen-reader audit. Network request capture was not available through the browser read-only API; evidence is absence of ad transport in source, response/script checks and release-lock tests, not a claimed full network trace.

## Data preservation

Read-only checks of **production `hjcskfmssgpdgrhhqzvk`** before and after local development matched. Digest method: `md5(string_agg(md5(to_jsonb(row)::text), '' order by id))`. No customer details were retrieved into reports.

| Relation | Before count | After count | Matching aggregate digest |
| --- | ---: | ---: | --- |
| products | 49 | 49 | `8d89f980830d6e71891f99cf92e25473` |
| orders | 10 | 10 | `6287681630723d948b9d36ea08d9b9a3` |
| inventory_ledger | 21 | 21 | `f75eb0eaa22644db1b4c0b20f77c74e2` |

Production `shop_editorial_records` remains absent. The public active-catalog snapshot contains 27 products and was acquired 2026-12-12T09:57:53.230848+00:00. Local data are copies of public catalog fields, not customer/order records. Availability calculations reuse the canonical inventory helper and sold-out/variant handling. Snapshot dates are explicit, not refreshed merely because the copy is read again.

All three static public article definitions and pages remain unchanged. Only two existing application files are extended: the admin landing link and private-route analytics exclusion; all other application code is additive. Root ignore rules exclude local artifacts and TypeScript build info. Original dirty checkout is not the delivery branch and was not reset/staged/deployed. Historical shipping, Merchant Center, Etsy retirement and Scout functionality are preserved.

## Limitations and exact gates

No safe hosted Shop test backend exists. Current Vercel previews share production service credentials. No Shop deployment, hosted migration, provider connection, real transaction, public article/policy publication or DNS change occurred. The initial shared-repository push did trigger a separate unchanged Scout Preview (target null), recorded below. Fresh real-owner hosted sign-in, provider reporting, actual checkout/payment/shipping, real consent withdrawal and hosted persistence remain unperformed.

The production-mode local build and public read-only smoke checks do not prove future isolated hosting. Founder approval and a verified infrastructure quote precede provisioning; exact hosted schema approval and credential isolation precede migration/deployment. Do not infer cost authorization from the Academy project approval.

## Reproduction

Use the isolated Shop checkout and normal `npm test`, `node node_modules/typescript/bin/tsc --noEmit`, `npm run build`. The local-only API script is `node --import tsx scripts/verify-editorial-local.ts`; it refuses any database URL other than loopback 57721 and requires the documented local stack/status file. Never substitute a hosted status file or production credentials. Database assertions are transaction-wrapped and must run only in disposable `supabase_db_bcn-shop-prompt07`.

Supplemental lint used the installed Academy tooling read-only with a temporary flat configuration, TypeScript parser, hooks rules and JavaScript correctness rules. The root Shop lint setup remains a separate baseline tooling repair. See `CHECKPOINT.json` for the final application/source checkpoint, draft PR and documentation synchronization receipt.

The Shop vercel.json excludes only codex/2-shop-advertising-readiness from automatic Git deployments, preventing a review push from using the existing shared-service preview configuration. Existing cron definitions and all other branch behavior are preserved; no provider setting or sibling application configuration was changed. Official reference: https://vercel.com/docs/project-configuration/git-configuration .

## Shared-repository preview side effect and approved resolution

The initial review push generated separate Scout Preview `dpl_FtKUKMFbPjsgwkpRkX2gNLYXbW5s` (target null); no production promotion or Scout application change occurred. Shop automatic deployment was already excluded. The founder then explicitly approved adding the same exact-branch exclusion to `web-dashboard/vercel.json` and pushing the final receipt. Both config files were compared to the production baseline after removing only the new git property: existing cron definitions, headers and rewrites match. No other branch or provider setting changed. This is a scoped deployment-prevention change, not Scout development or hosted release authorization.

Native handoff readback: existing Shop advertising brief v1.1, Academy Master v1.102 and design queue, required-revision writes and historical preservation verified. Academy Review remains v73. Receipt: CHECKPOINT.json. The saved code checkpoint remains 8e58981; subsequent guard/documentation commits do not change the tested Shop application.