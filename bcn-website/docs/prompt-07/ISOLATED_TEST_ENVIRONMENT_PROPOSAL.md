# Isolated Shop founder-testing proposal

December 12, 2026. **Proposal only; stop for approval.** No service, database, account, deployment, migration, subscription or spending setting was created or changed for this proposal.

## Acceptance and scope

The founder conditionally accepts Prompt 07 as a **completed local development milestone** at application source `8e58981ef3dd614c277e8e25aef4c81fc469dea7`, saved checkpoint `bbd328430e9ef3aea6e4a7629f023e432877c141`, draft [Shop PR #3](https://github.com/greenjosh327/bcn-plant-scout/pull/3). **Final functional acceptance remains pending hosted testing and founder visual review.** Existing unperformed checklist items remain unchecked. This decision does not approve hosting expenditure, migrations, advertising, article publication, a PR merge or Prompt 11.

Initial hosted scope: private Prompt 07 article editing, metadata/sources, fictional catalog relationships, versions/archive/restore, inert advertising requests and previews, and revenue planning. Catalog/product displays use fictional fixtures. This is not a live checkout, shipping or full Shop launch. Existing production and Academy systems remain outside the test boundary.

## Recommended services

| Service | Proposed configuration | Why |
| --- | --- | --- |
| Vercel | New, separate `bcn-shop-founder-testing` project in the existing Pro team `team_OzxbCF2PLpqfHA8EfDp269y7`; name availability not yet checked | Independent environment variables, deployment history, aliases and rollback |
| Supabase | New standalone Micro project in existing Base Camp North Pro organization `eqwmkjdcyvwedqjkcbby`, proposed US East region | Separate database, Auth, storage and keys; no production branch/clone or Academy reuse |
| Access | Vercel Authentication on Preview URLs plus normal Shop admin sign-in and database authorization | Existing founder Vercel access; isolated test account, no additional paid seat |
| URL / TLS | Generated protected `.vercel.app` Preview URL initially; optional stable protected alias after verification | No domain purchase, DNS change or paid custom preview suffix |
| Test commerce | Local deterministic payment and shipping stubs, clearly labeled | No Stripe/Shippo account connection, label, charge or webhook delivery |
| Email | None | No SMTP provider, mailbox, license, marketing or automatic setup email |
| Media / backup | Test-owned static images or isolated storage; manual encrypted test-data exports | No production image/storage credentials or new backup add-on |
| Ads / analytics / jobs | Disabled throughout test environment | No AdSense, CMP activation, Google tags, external notifications, imports or scheduled jobs |

No provisioning has occurred. A proposed name is not a working URL.

## Exact quoted costs and billing qualifications

USD, before applicable tax. Checked December 12, 2026. The founder explicitly selected Base Camp North for the **read-only quote**, not spending. Supabase reports that organization is Pro. The Vercel billing page displays the existing team as **Pro**. The Vercel charges API returned `404 Plan not found`; actual invoices, remaining shared credits and current consumption are therefore **not verified**.

| Recommended item | Additional recurring base | One-time provider fee |
| --- | ---: | ---: |
| Separate Vercel project on existing Pro, same existing deploying owner | $0 subscription/seat increase; metered usage can increase | $0 |
| Standalone Supabase Micro project in existing Pro organization | Tool quote **$10/month**; underlying compute **$0.01344/hour** | $0 |
| Included Auth/storage within available plan allowances | $0 additional base; quota overages separate | $0 |
| Generated Vercel URL, TLS and Vercel Authentication | $0 additional base | $0 |
| Payment/shipping stubs, no SMTP, no ads/CMP/monitoring purchases | $0 | $0 |
| **Recommended base budget** | **$10/month**, excluding usage and tax | **$0** |

The $10 quote is a **monthly budget estimate, not an exact flat compute invoice**. The published Micro rate is hourly: 720 hours = **$9.6768**; 730 = **$9.8112**; 744 = **$9.99936**, before provider rounding, credits, usage and tax. These compute amounts are the underlying project cost, **not another charge added to $10**. No second $25 Pro subscription is needed in the existing organization. Existing organization compute credits must not be counted twice. [Supabase compute pricing](https://supabase.com/docs/guides/platform/compute-and-disk), [plan pricing](https://supabase.com/pricing).

The existing Vercel Pro platform fee is $20/month with one deploying seat and $20 usage credit; these already-existing charges are not proposed additional charges. Do not invite another deploying member. There is no proposed paid Password Protection, SSO, custom suffix, static IP or monitoring add-on. Standard Vercel Authentication is included for Preview protection. [Vercel Pro pricing](https://vercel.com/docs/plans/pro-plan), [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication).

### Variable charges — not an invented fixed total

Actual additional usage cannot be priced exactly before use and without verified remaining shared allowances. Relevant published rates include:

| Meter | Published allowance/rate | Treatment |
| --- | --- | --- |
| Supabase egress | Pro 250 GB included, then $0.09/GB | Shared organization allowance; do not assume unused capacity |
| Supabase disk | 8 GB/project included, then $0.125/GB | Small fictional dataset; no disk expansion proposed |
| Supabase Auth | 100,000 MAU included, then $0.00325/MAU | Founder and disposable fixtures only |
| Supabase file storage | 100 GB included, then approximately $0.0213/GB | Tiny test assets; avoid copies of production media |
| Vercel active CPU / memory | Regional rates start at $0.128/hour and $0.0106/GB-hour | Actual region/configuration and existing credit affect charge |
| Vercel function invocations | $0.60/million after applicable inclusion | No automated traffic generators |

Other applicable Vercel build, storage, transfer and request meters remain subject to the existing account's actual plan and regional configuration. No claim is made that the above list covers every possible provider charge. [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [Vercel usage pricing](https://vercel.com/pricing).

Recommended founder decision: approve **up to $10/month compute base plus a separately chosen usage allowance**. Suggested operating allowance is $5/month, for a **$15/month pre-tax operating budget**, not a provider-enforced hard ceiling. If no usage allowance is approved, stop before deployment unless remaining included capacity is verified sufficient. Do not silently accept charges beyond approval.

Supabase's organization spend cap does not cap compute or all add-ons. Vercel team-wide auto-pause could interrupt production. **Do not change shared organization/team spend settings or pause shared production projects.** Use manual project-level usage review, small fixtures, no jobs and test-only suspension when a budget threshold is approached. Current remaining credits and any reliable project-specific enforcement must be verified before execution. [Supabase cost-control exclusions](https://supabase.com/docs/guides/platform/cost-control), [Vercel spend management](https://vercel.com/docs/pricing/manage-and-optimize-usage).

### Free and alternative options

| Option | Additional base / setup | Trade-off |
| --- | --- | --- |
| Existing Vercel Pro + new Supabase **Free organization/project** | $0/month base and $0 setup, plus any incremental Vercel usage | Free project quota/eligibility must be confirmed; pauses after one week of inactivity, 500 MB DB, 1 GB storage, 5 GB egress and no automatic backups. Suitable for occasional review, less stable |
| Existing Vercel Pro + recommended standalone project in existing Supabase Pro | $10/month quoted compute budget; $0 setup | No inactivity pause; separate project data/credentials, shared billing allowances |
| Existing Vercel Pro + separate new Supabase Pro organization | Published starting $25/month, first-project compute allowance included; $0 setup | Independent billing/spend policy, higher base; new organization needs explicit selection/quote before provisioning |
| Existing-organization Supabase branch | Quoted $0.01344/hour; $9.8112 at 730 hours; $0 setup | Not recommended: tied to a parent project/schema lifecycle with negligible savings over a standalone project |

Free and paid Supabase projects cannot mix inside one organization; the free alternative needs a separately approved Free organization. The inventory currently shows only the existing Pro organization and its three projects; it is not proof of reserved free-tier capacity. Vercel Hobby's $0 plan is restricted to personal/noncommercial use, so it is not proposed for this business test site. Existing Pro is already available. [Supabase organization/free limits](https://supabase.com/docs/guides/platform/billing-on-supabase), [Vercel terms](https://vercel.com/legal/terms).

## Production isolation design

1. **No production credentials.** Create the Vercel project empty rather than cloning/importing settings from the Shop. Do not attach Supabase Marketplace synchronization or team shared variables. Allow only newly issued test-project URL/publishable/server keys and test-only environment settings. Never deploy Vercel/Supabase operator access tokens into the application.
2. **Deny existing backends.** Build and runtime preflight must reject production Shop `hjcskfmssgpdgrhhqzvk`, Academy production `tsyqlnlqeleyopelicoo`, Academy testing `lutxtqykywqswtddidxj`, the existing Shop/Scout Vercel project IDs, and unknown targets. The new Supabase project ref and Vercel ID must match an approved immutable release manifest. Unset/mismatched configuration fails before a database/integration call; no fallback.
3. **Explicit hosted adapter work is required.** Existing `editorialBackendAllowed` accepts only local port 57721. Do not simply remove this protection. After approval, add an exact allowlist for the newly approved test project/host, preserving the local mode and existing production denials. Apply the same target checks to all server/browser database factories used by exposed test routes.
4. **No payment or shipping capability.** Stripe/Shippo/webhook secrets, merchant/advertising identifiers and production integration settings must be absent. Payment, quote, label, fulfillment, external-email and webhook routes must return a clear test-disabled response or use deterministic stubs before constructing any external provider client. Missing keys alone are not the full safeguard. Stripe test mode is not needed for initial Prompt07 acceptance and remains a separate optional future scope.
5. **Fictional data only.** Seed a handful of `TEST-ONLY` product IDs, inventory quantities, images and article fixtures in the new database. Do not clone products, orders, addresses, customers, tokens, Scout users or founder records. Any fictional orders needed for later visual checks must be clearly labeled and cannot trigger provider calls. Public/static source articles remain retained code, not newly published drafts.
6. **Separate identity.** The founder gets a new isolated Shop test Auth identity and test-only `bcn_admins` membership through the approved setup workflow. Normal Shop server verification and database RLS remain enforced. Preserve existing production/Academy authentication and MFA. Founder chooses their test password securely; no password or recovery material belongs in this proposal. No setup email or account invitation is sent without specific approval. Disposable normal-user fixtures stay separate from the founder.
7. **Whole-site private access.** Require Vercel Authentication on every generated Preview/alias plus application owner authorization for administrative/API operations. No public registration, public share/bypass links, anonymous private-record reads or public draft projection. Test unauthenticated and ordinary-user denial by normal workflows. Robots/noindex and private/no-store are supplementary, not access controls.
8. **No production navigation traps.** Test-only headers, footer, product cards, account links and forms must target the isolated origin/fixtures, or visibly disable unavailable actions. Current hardcoded live Shop product links must not become a path into production commerce during founder testing. Retain official external source references as clearly external links without transmitting account tokens. No credential/session handoff to production.
9. **No tracking or scheduled work.** Disable the existing default Google tag and first-party collection only in the new test environment; production commerce analytics remain unchanged. Advertising/Auto ads stay off. The preview-only deployment configuration must have zero cron schedules; retain original source cron definitions and both approved source branch guards byte-for-byte. No acquisition, cleanup dispatch, external notifications or automated publishing.

These are design requirements, not implemented hosted isolation claims. With only test credentials and fail-closed integration routes, application actions can affect only the isolated database; independently logging into production outside the test site remains a separate service-owner action. This proposal does not claim an independent cybersecurity review.

## Deployment and migration procedure after separate approval

1. Re-read PR3, current production identifiers, native decisions, organization quote and provider configuration. Confirm founder budget and selected tier; do not reuse the Academy's prior spending approval.
2. Prepare changes in a clean independent dependency checkout. Preserve both `git.deploymentEnabled["codex/2-shop-advertising-readiness"] = false` entries in Shop and Scout configs. Keep PR3 draft/unmerged; do not change either production branch.
3. Provision only the approved new project(s), record their IDs and acquire separate keys without exposing values. No default production/preview environment inheritance. Review effective variable names, project targets and excluded provider integrations before building.
4. Reconcile the minimal canonical SQL dependencies for `bcn_admins`, products, variants, images and bundle availability. Existing local compatibility fixtures are not automatically a hosted migration. Generate any required new migration with the CLI, save exact SQL/hash and a schema/seed manifest; exclude production data. The retained editorial migration `20261212095327_shop_editorial_readiness.sql` has SHA-256 `0ac836f52164e8776753a6c803cd792b1291ee3bb7a571956d3c4e5cd19d5d9e`.
5. Replay the complete proposed sequence on a freshly verified disposable **local** database; run schema lint, pgTAP, API authorization and application checks. Obtain the separately required approval for the **exact hosted SQL list** before execution. Never blindly replay a production migration directory, repair production history, clone production or reset a hosted database.
6. Apply once only to the new isolated project after target/history verification; read back schema/functions/RLS/grants and seed counts. Save evidence, not keys. Create only authorized test identities; no existing account role changes.
7. Create a manual **Preview-target** deployment on the new Vercel project from the reviewed commit/configuration, with no Git auto-deploy connection, production domains, webhooks or cron. The reviewed build manifest must confirm team/project/ref, safe origin, no active live integration configuration, no secret files uploaded, and disabled ads/tracking/registration. Do not promote even this new project's deployment to a Production target under the current requested scope.
8. Verify protection on every generated URL before signing in. Deliver the actual verified URL and normal founder sign-in instructions only after hosted tests pass; do not substitute the local URL or the unrelated Scout preview.

## Required hosted acceptance tests

| Gate | Required evidence |
| --- | --- |
| Target isolation | Known production/Academy/missing/wrong configurations fail before any client call; test manifest IDs match provider readback |
| Credentials/integrations | No production/provider secrets inherited; payment/shipping/webhook/email operations unavailable; no external mutations |
| Privacy | Vercel gate, normal application owner access, ordinary/anonymous API and direct DB denials; noindex/private caching |
| Identity | Founder normal login, refresh/re-login and a second computer; no reused production tokens; secure manual recovery route |
| Article workflow | Create/edit sources/metadata/fictional product relation, save/readback, history, stale revision, archive/restore and revision restoration |
| Advertising | Requested versus effective off; article/device exclusions; zero/one/multiple neutral layouts; no live ad traffic |
| Planner | Known baseline/alternative calculations, zeroes, invalid inputs and projections clearly separated from actual metrics |
| Layout/accessibility | Desktop/tablet/mobile 1440/1024/768/390/320, keyboard, focus, labels, reflow and visible errors; founder visual review |
| Commerce boundary | Fixture product views work; payment/label/notification actions remain stubbed/disabled; no links or forms silently open live administration/checkout |
| Data preservation | Test fixtures archived/restored after checks; production read-only aggregate inventory unchanged if such verification remains authorized; no real records copied |
| Regression | Project-owned full ESLint, TypeScript, complete tests, optimized build, local DB lint/pgTAP and normal hosted API checks, exact current results |

Historical Prompt07 counts remain 230 application tests, 28 local API checks and 24 DB assertions. They are **not newly executed or hosted results for this proposal**. New counts must be reported after future implementation and hosting. Final functional acceptance belongs to the founder after actual hosted and visual evidence.

## Rollback and shutdown

- Record the last known-good **test** commit, deployment ID, migration history and test data export before changes. Roll back only the new Preview alias/deployment; never promote or roll back existing Shop/Scout production.
- On an isolation/protection failure, close test access or pause only the new test deployment immediately, invalidate only its sessions/keys if necessary and preserve redacted logs. Do not rotate production/Academy keys or change team-wide settings.
- Use forward corrective migrations or a separately approved restore from a test-only backup. Never reset/drop a hosted database automatically. Draft revision restoration remains append-only.
- Rebuild a disposable local environment for diagnosis; recreating/deleting a hosted project requires explicit approval and a saved test-data export. A Vercel rollback does not roll back Supabase data or environment variables automatically.
- Free tier requires manual exports because automatic backups are absent; Pro's backups still require a verified restore procedure. Paid compute continues until the applicable provider shutdown/deletion completes; do not promise that closing the browser or pausing a deployment stops Supabase billing.
- Retire only approved test resources, after founder acceptance or cancellation; preserve reports and history. Leave both approved deployment guards and PR3 unmerged.

## ESLint and approval decisions

See [ESLINT_RECOMMENDATION.md](ESLINT_RECOMMENDATION.md). The configuration defect is confirmed, and a compatible resolution is proposed without installing dependencies or changing application code here.

Founder decisions:

1. Select recommended standalone Pro project in the existing organization (**$10 quoted monthly compute budget, $0 setup**) or the **$0-base Free organization** alternative with pause/backup limits.
2. Set the usage allowance: suggested **$5/month**, producing a **$15 pre-tax operating budget**; acknowledge it is not an exact provider hard cap. Choose $0 if only verified remaining included capacity may be used.
3. Authorize preparation/provisioning and manual protected **Preview** deployment for the named isolated scope, or request changes. Exact hosted migrations and account setup must receive their required separate approvals after their manifests are ready. No emails or invitations are implicitly authorized.
4. Approve the proposed project-owned lint repair as part of hosted-readiness implementation; keep the current framework version and preserve legacy business behavior.

No acceptance checkbox or quote authorizes execution by itself. Stop for founder approval. Advertising, public article/policy publication, production deployment, branch merges and Prompt11 remain prohibited.
