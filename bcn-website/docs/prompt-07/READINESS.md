# Advertising, consent and business readiness

December 12, 2026. All effective advertising remains disabled. No provider script, ad request, Auto ads, submission, DNS write, account creation or purchase is implemented by this assignment.

## Placements

| Placement | Proposed location | Proposed BCN layout rule | Status |
| --- | --- | --- | --- |
| `after-introduction` | After first body paragraph | At least 400 words, article review request, device eligibility | Neutral private sample only |
| `long-article` | Middle of body | At least 1,200 words and same gates | Neutral private sample only |
| `after-content` | After article body, before references/products | At least 400 words and same gates | Neutral private sample only |

These word thresholds are proposed BCN design rules, **not Google policy**. Default article eligibility is excluded. Private samples intentionally show layout proposals independently of requested serving switches, while honoring article opt-out, length and device choices. No sample is a live ad. The runtime eligibility result always returns effective false even with every request on and a granted-consent input.

## Exclusions

Only an exact `/articles/{slug}` match is considered by the future eligibility model. All actual public routes remain ad-free because no transport exists.

| Always excluded | Scope |
| --- | --- |
| Commerce | Homepage, categories/listings, products, cart, checkout, payment, confirmation |
| Accounts | Customer account/order history, admin, inventory |
| Other services | Plant Scout, contests/giveaways, contact forms |
| Information | Legal/privacy pages, article directory, error pages |
| Formats | Auto ads, pop-ups, interstitials and sticky ads |

## Administration

The normal Shop admin sign-in protects Articles, Advertising, Private preview and Revenue planning. Changes need a reason, confirmation and current revision. Controls include global requested state, per-placement requests, device flags, publisher/unit fields, reported site status, consent readiness and a disable-all-requests action. Saving any identifier is inert. Approval is labeled reported/unverified. Effective status, active placements and activation blockers are explicit.

No legitimate publisher ID, ad unit, seller record or approved AdSense account has been verified. Leave fields empty. Do not mistake a reported-ready selection for provider verification.

## Shared-domain plan

Use one legitimate business AdSense account if ownership/payee review confirms eligibility; do not create duplicate accounts. Register and verify the registrable site `basecampnorthpa.com`; ordinary `training` and `shop` subdomains are not separate Sites entries. Keep Academy/Shop application release locks and placement/unit namespaces independent. Use distinct real units/custom reporting channels where supported, with explicit attribution and access review.

Founder/operator steps, not performed:

1. Inspect the existing legitimate account, payee/business identity and current Sites status.
2. Select an approved root-domain verification method, without placing an advertising script on excluded commerce routes.
3. Obtain the exact authorized `google.com` seller record from the account for root `/ads.txt`; do not invent IDs or `DIRECT` relationships.
4. Review root/subdomain crawler handling in official ads.txt documentation and the actual serving topology before any change. Production root currently routes through the Shop project, but no ads.txt/DNS change is authorized here.
5. Configure real Academy and Shop units separately only after content, rights, ethics and consent review.
6. Verify each site's independent emergency disable and consent behavior in an isolated hosted environment.
7. Obtain explicit activation/publication/production approval. Site readiness is not approval.

Official references revalidated December 12, 2026:

- [AdSense Sites management and subdomain changes](https://support.google.com/adsense/answer/12170421).
- [Google CMP requirements](https://support.google.com/adsense/answer/13554116).
- [AdSense ads.txt guide](https://support.google.com/adsense/answer/7532444) — consult exact account-specific instructions before publishing a seller record.

## Privacy and consent

| Requirement | Current evidence / next approval |
| --- | --- |
| Existing cart/auth storage | Retained; distinguish essential functionality from advertising |
| Existing first-party and Google analytics | Actual implementation described by published Shop privacy page; regional/legal review still needed |
| Personalized/non-personalized ads | Neither enabled; both require an appropriate legal/consent assessment |
| EEA/UK/Switzerland personalized ads | Google requires a certified CMP integrated with the IAB TCF; certification alone is not legal approval |
| Consent withdrawal | Future CMP design must offer persistent reopening, revoke future requests and respect applicable storage handling |
| Regional choices | Legal reviewer must determine applicable notice, consent, opt-out, age and state privacy obligations |
| Processor disclosures | Document Google advertising purposes/storage/transfers separately from existing Stripe, Shippo, Supabase and Vercel processing |
| Records/retention | Define consent version, proof, retention and deletion with legal review; do not claim these are implemented |
| Policies | Prepare proposed updates to existing Shop privacy/cookie disclosures; do not publish revised policies |
| Costs | No new fixed cost or purchase incurred. CMP/infrastructure quotes and existing provider invoices are not verified; obtain exact plan/usage quote before approval |

Suggested unpublished disclosure additions: identify future Google advertising and measurement, explain purposes and regional controls, name the chosen CMP after selection, explain how to reopen/withdraw choices and link relevant provider information. Do not state that ads or a consent provider are currently active. Academy policies remain separate; share strategy, not blanket consent assumptions.

## Revenue planning

Owner-only `/admin/editorial`, Revenue planning. Inputs are illustrative and adjustable. Eligible views = article views × eligible percentage. Monthly advertising = eligible views × page RPM / 1,000; annual = monthly × 12. Product clicks = all article views × click rate. Assisted orders = clicks × conversion rate; product revenue = orders × average order value; gross profit = orders × gross profit/order. Combined = advertising + product gross profit. It is not net income or guaranteed revenue.

| Scenario | Monthly ads | Annual ads | Orders | Product revenue | Product gross profit | Combined monthly |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10,000 views; 60% eligible; $8 RPM; 5% clicks; 2% conversion; $30 order; $12 profit | $48 | $576 | 10 | $300 | $120 | $168 |
| 50,000 views; 80% eligible; $10 RPM; 4% clicks; 3% conversion; $40 order; $15 profit | $400 | $4,800 | 60 | $2,400 | $900 | $1,300 |

Actual current traffic, ad revenue, conversion and attribution were not retrieved. Historical planning-brief traffic figures are not current actual results. Zero/invalid/over-100-percent inputs are tested; product projections are not incorrectly reduced by the ad-eligible percentage.
