# BCN nursery and Shop canonical audit

Status: implemented and verified locally; **not deployed, pushed or committed**.
Audit date: November 14, 2026 (Eastern Time).

## Approved direction

The owner selected a distinct Shop storefront: serve the existing product catalog
at `https://shop.basecampnorthpa.com/`, keep the nursery homepage on
`https://basecampnorthpa.com/`, preserve product URLs and checkout, and present
results before deployment. No Merchant Center, Ads, shipping, Square, credential,
feed or database changes are part of this task.

## Findings and resulting behavior

The public audit fetched both hosts' homepages, catalog/category/product pages,
policy page, robots, sitemaps and redirect paths. Both production homepages had
the same nursery content and main-domain canonical. Their main-content SHA-256
was `59736fd223790aafc417ab7bda30dfd67958b9904ba8033759b740e98fd28947`.
The actual catalog was at `/shop`; production catalog and product canonicals
also pointed to the main domain. Both public robots responses advertised the
main-domain sitemap. This was shared-app duplication, not an already distinct
Shop homepage.

| URL or feature | Locally implemented result |
| --- | --- |
| Main-domain `/` | Original nursery homepage; main-domain self-canonical |
| Shop-domain `/` | Existing catalog and purchasing components; Shop self-canonical |
| `/shop` on main, www or Shop | Permanent 308 to Shop `/`, preserving query parameters |
| Shop `/?category=Seeds`, `Plants`, `Cuttings` | Category title/content and category self-canonical; indexed only with matching active products |
| Sorting and tracking parameters | Canonical to category or root without those parameters |
| Internal search, invalid categories, empty collections | `noindex, follow`; excluded from sitemap |
| `/shop/product/{slug}` | Existing path preserved; canonical and Open Graph URL on Shop |
| Product `?variant=...` | Existing variant selection retained; canonical to parent product, variant offer URL retained in JSON-LD |
| Main-host product duplicates | Still accessible; canonical to corresponding Shop product, no forced cart-origin redirect |
| Main sitemap | Main nursery, about and article URLs only |
| Shop sitemap | Shop root, nonempty categories, policy/contact pages and active product URLs only |
| Robots | Own-host sitemap; existing private-route exclusions retained |
| Structured data | Separate Shop WebSite/CollectionPage, retained BCN organization identity; product breadcrumb starts at Shop root |
| Navigation | Shop and product-card links target Shop; article/about links target main website |

The root layout is unchanged. Its verification token, analytics scripts, brand
metadata and icons remain intact. Page metadata supplies the appropriate origin.
This installed Next.js release drops query parameters from root canonical/OG
URLs when resolving against metadataBase. Category metadata explicitly clears
that base and uses absolute canonical, social and image URLs. A regression test
executes the installed Next resolver, and production HTML was checked as well.
No dependency or framework change was needed.

The shared catalog component preserves existing inventory, filtering, sorting,
product cards, add-to-cart controls and styles. The sitemap uses the pre-existing
strict catalog loader: a catalog outage returns an error rather than publishing
sample products or a replacement incomplete Shop sitemap. Storefront fallback
behavior itself is unchanged.

## Exact task file changes

Modified existing working files (some already contained unrelated pending work):

- `app/page.tsx`: host-selected nursery/catalog content and metadata.
- `app/shop/page.tsx`: shared catalog wrapper behind the legacy redirect.
- `app/robots.ts`: host-specific robots output.
- `app/sitemap.ts`: host-specific sitemap and strict Shop catalog read.
- `components/product-card.tsx`: Shop product-link origin only.
- `components/site-header.tsx`: public navigation destinations.
- `lib/seo.ts`: origin-aware metadata, root alias, query-category and search rules.
- `lib/storefront.ts`: main origin and strict request-host selection.
- `lib/structured-data.ts`: Shop homepage graph and product breadcrumb.
- `next.config.ts`: host-scoped `/shop` redirect.
- `tests/seo.test.ts`: updated legacy catalog canonical expectation.

Added:

- `components/shop-catalog.tsx`: extracted existing catalog UI with category links.
- `lib/catalog-navigation.ts`: category/query normalization.
- `lib/shop-page-data.ts`: shared catalog loading, filters and sorting.
- `lib/seo-sitemap.ts`: testable sitemap and robots builders.
- `tests/canonical-storefront.test.ts`: eight canonical/routing/schema tests.
- `docs/canonical-seo-audit.md`: this report.

`app/layout.tsx` and `tests/structured-data.test.ts` match the task-start snapshots.
Product route, checkout, shipping, feeds, Google integration clients and database
logic were not edited during this task. Existing unrelated modifications remain
in the working tree and must not be bundled into an SEO release indiscriminately.

## Validation completed

- `npm.cmd test`: **234 passed, zero failed**, including eight new regression tests.
- `npx.cmd tsc --noEmit`: passed.
- `npm.cmd run build`: passed (Next.js 15.5.20).
- HTTP verification against the local production server, using actual `Host`
  headers for both domains: passed.
- Checked distinct root content and head canonical, exact Google verification
  token present once, existing `G-KHYPDHB4W4` analytics tag present, JSON-LD,
  category/search metadata and query-preserving 308s on all three public hosts.
- Main sitemap: 6 own-host URLs. Shop sitemap: 40 own-host URLs, including
  32 active products. All 32 product URLs returned 200 with their expected
  self-canonicals and without noindex. Counts reflect the catalog read at test time.
- Both host cart routes returned 200. Known product variant retained its offer URL.
  Unknown request hosts could not inject a canonical origin.
- No payments, labels, database writes or Google configuration writes were made.

HTTP tests establish routing and rendered output, not a completed payment flow.
No live checkout purchase or live post-deployment verification was performed.

## SEO risks and release safeguards

1. Google must recrawl and reassess canonicals after deployment; index updates
   and rankings are not immediate or guaranteed. This is a deliberate change to
   Shop-root content plus consolidation of legacy catalog URLs.
2. Cart storage is already browser-origin scoped. Existing main-domain carts
   are not transferred to Shop. Cart routes and purchase handlers remain intact;
   main-host product URLs stay accessible. New navigation favors Shop.
3. Host-specific pages, robots and sitemaps are dynamic. Public-host behavior
   still needs read-back verification through the production CDN after approval.
4. The repository contains substantial pending work from other assignments.
   Prepare a scoped release from an approved production baseline; do not deploy
   the entire dirty directory or accidentally activate the Merchant feed.
5. Empty categories intentionally stay out of the index/sitemap. Sitemap catalog
   errors fail visibly and should be monitored.

## After deployment approval

Prepare the scoped release, repeat relevant tests/build, then deploy only the
approved SEO changes and their dependencies. Read back both public roots,
category/product pages, verification/analytics, redirects, robots and sitemaps.
Use the existing Search Console owner property to inspect the new Shop root
and representative products; submit both own-host sitemaps and request indexing
where appropriate. Do not create a duplicate property or alter Merchant Center
products, feeds, shipping, Ads or Square.

Deployment approval is outstanding. Production remains unchanged by this task.
