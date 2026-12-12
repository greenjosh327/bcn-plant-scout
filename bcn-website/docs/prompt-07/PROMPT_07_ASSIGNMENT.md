# Base Camp North — Prompt 07
## BCN Shop Advertising, Educational Articles and AdSense Readiness

### 1. Record BCN Academy founder acceptance

Before switching projects, record the founder's formal acceptance of Prompt 06 — Advertising and AdSense Readiness, with all ten acceptance checks passed.

Academy baseline:

- Deployed application: `742678d`.
- Saved checkpoint: `22bb5e0`.
- Draft PR #34.
- Master Brief v1.100.
- Review Register v72.
- 937 application tests passed.
- 456 database checks passed.
- 323 instructional file hashes preserved.

Update and verify the Academy Master Brief, Review Register, design queue, founder acceptance checklist, project status and draft PR #34.

Preserve all previous acceptance decisions and historical records.

Advertising activation, AdSense verification, consent configuration, legal approval, ethics review and production release remain separate.

Do not activate Academy advertising.

### 2. Switch to the BCN Shop project

Target website:

https://shop.basecampnorthpa.com

Identify and verify the correct:

- GitHub repository.
- Local working directory.
- Vercel project.
- Supabase project.
- Production deployment.
- Existing development branches.
- Existing administrative architecture.
- Project documentation.

Do not assume that BCN Shop uses the Academy repository, database or deployment configuration.

Inspect the current working state before modifying anything.

Preserve unrelated changes and existing development work.

### 3. Assignment objective

Prepare BCN Shop for future Google AdSense monetization through educational articles.

Maintain the Shop's primary purpose:

- Selling seeds.
- Selling trees and live plants.
- Supporting native plant conservation.
- Providing educational growing information.
- Promoting Base Camp North.

Advertising must supplement product sales, not compete with them.

Reuse lessons learned from Academy Prompt 06 where appropriate, without blindly copying its implementation.

### 4. Existing website audit

Inspect existing functionality for:

- Shop homepage.
- Product catalog.
- Product detail pages.
- Shopping cart.
- Checkout.
- Customer accounts.
- Order management.
- Inventory management.
- Article or blog functionality.
- Educational growing guides.
- Search engine optimization.
- Analytics.
- Google Merchant Center integration.
- Administrative tools.
- Privacy and cookie policies.
- Plant Scout integration.
- Existing advertising or tracking configuration.

Identify completed, partial and unavailable capabilities.

Do not replace working functionality unnecessarily.

### 5. Educational article infrastructure

Inspect whether BCN Shop already supports educational articles.

If an article system exists, extend it rather than creating a duplicate.

If one does not exist, implement a minimal maintainable article system using the existing project architecture.

Support:

- Article title.
- URL slug.
- Summary.
- Article body.
- Featured image.
- Image alternative text.
- Author.
- Publication date.
- Last updated date.
- Category.
- Tags.
- Source references.
- Related products.
- SEO title.
- Meta description.
- Draft status.
- Private preview.
- Published status.
- Advertising eligibility.
- Archive and restoration.
- Revision history where supported.

Preserve existing articles and educational content.

Do not automatically publish new articles.

If new hosted database infrastructure is required, prepare and test the proposed changes locally and request approval before applying hosted migrations.

### 6. Educational article categories

Prepare the article system to support these Base Camp North subject areas:

1. Seed germination.
2. Cold stratification.
3. Seed collection and storage.
4. Native trees.
5. Native shrubs.
6. Native wildflowers.
7. Milkweed and pollinators.
8. Tree propagation.
9. Hardwood and softwood cuttings.
10. Greenhouse gardening.
11. Air-pruning containers.
12. Fruit and nut trees.
13. Wildlife habitat.
14. Native plant conservation.
15. Seasonal growing guides.

Reuse existing categories where possible.

Avoid creating redundant categories.

Do not generate large quantities of articles or publish unreviewed growing recommendations.

### 7. Article-to-product integration

Educational articles should help customers discover relevant BCN products.

Support appropriate links or product cards for:

- Available seed packs.
- Live plants.
- Trees.
- Related growing supplies, if offered.

Use actual catalog records and current availability.

Do not create fictional products, prices, inventory or customer reviews.

Handle unavailable products gracefully.

Keep Base Camp North product recommendations visually distinct from third-party advertising.

Prioritize relevant product discovery over advertisement placement.

### 8. Approved advertising placements

Prepare advertising placements only within eligible educational article pages.

Supported placements may include:

- One responsive banner following the article introduction.
- One optional placement within sufficiently long articles.
- One optional placement following the article content.

Do not require every article to contain advertisements.

Allow individual articles to remain advertising-free.

Keep short articles free from excessive advertising.

Ensure advertisements are clearly distinguishable from BCN product recommendations and educational content.

### 9. Advertising exclusions

Do not display advertisements on:

- Shop homepage.
- Product category pages.
- Product listings.
- Product detail pages.
- Shopping cart.
- Checkout.
- Payment pages.
- Order confirmation.
- Customer accounts.
- Order history.
- Contact forms.
- Administration Center.
- Inventory management.
- Plant Scout pages.
- Contest or giveaway pages.
- Legal and privacy pages.
- Error pages.

Keep the article directory advertising-free initially.

Do not introduce pop-ups, interstitial advertisements, sticky advertisements or automatic sitewide placement.

Google Auto ads must remain disabled.

### 10. Centralized advertising configuration

Implement a reusable advertising configuration system supporting:

- Global advertising enable/disable control.
- Individual placement controls.
- Desktop and mobile eligibility.
- Publisher ID configuration.
- Ad unit ID configuration.
- Per-article advertising eligibility.
- Consent-dependent eligibility.
- Environment restrictions.
- Private preview mode.
- Requested versus effective status.
- Emergency global disable control.

Advertising must default to disabled.

A saved publisher ID or requested enable setting must not activate live advertising.

Maintain a separate effective release lock until founder authorization.

Do not install live advertising scripts or generate advertising network requests during this assignment.

### 11. BCN Shop administration

Create or extend an appropriate Advertising section within the existing BCN Shop administration interface.

Provide:

**Advertising overview**

- Requested status.
- Effective status.
- Publisher configuration.
- AdSense approval status.
- Consent readiness.
- Configured placements.
- Eligible articles.
- Outstanding activation requirements.

**Placement management**

- Placement identifier.
- Associated article location.
- Desktop eligibility.
- Mobile eligibility.
- Ad unit ID.
- Requested status.
- Effective status.
- Private preview.

**Article management**

- Advertising eligibility.
- Advertising exclusions.
- Draft and publication status.
- Related product links.
- Article preview.

**Administrative safeguards**

- Existing owner authorization.
- Confirmation for consequential changes.
- Existing audit history or appropriate supported revision tracking.
- Clear indication that private configuration cannot activate advertisements.

Reuse existing administrative conventions.

Do not introduce a separate authentication system.

### 12. Private advertising previews

Provide desktop and mobile previews of representative article layouts.

Use neutral placeholders labeled:

Advertising placement — private preview only.

Demonstrate:

- Article without advertisements.
- Article with one advertisement placement.
- Long article with multiple proposed placements.
- Article with related BCN products.
- Mobile article layout.

Verify that proposed placements do not interfere with reading, navigation or product discovery.

Do not display actual advertisements.

### 13. Google AdSense and shared domain strategy

Review the official Google documentation already collected during Academy Prompt 06.

Revalidate requirements where necessary.

Prepare a coordinated configuration plan for:

- basecampnorthpa.com.
- training.basecampnorthpa.com.
- shop.basecampnorthpa.com.

Determine:

- Correct AdSense site registration.
- Shared publisher account requirements.
- Domain verification.
- Root-domain ads.txt requirements.
- Subdomain handling.
- Separate Academy and Shop ad units.
- Independent website activation controls.
- Separate revenue reporting.

Use one legitimate business AdSense account where supported.

Do not create a duplicate account.

Do not invent publisher identifiers or seller records.

Do not submit websites for approval or modify production DNS.

### 14. Analytics and existing commerce tracking

Inspect the current BCN Shop analytics and commerce reporting.

Identify existing support for:

- Page views.
- Article views.
- Product views.
- Add-to-cart events.
- Checkout activity.
- Purchases.
- Conversion rates.
- Traffic sources.
- Google Merchant Center reporting.

Preserve existing authorized commerce tracking and integrations.

Do not disable working analytics merely because new advertising tracking remains disabled.

Prepare a plan for measuring:

- Article traffic.
- Advertising-eligible article views.
- Article-to-product clicks.
- Article-assisted purchases.
- Advertising revenue.

Do not introduce new tracking scripts, cookies or analytics providers without approval.

Clearly distinguish actual metrics from unavailable metrics and projections.

### 15. Revenue planning calculator

Provide an owner-only calculator supporting:

- Monthly article page views.
- Percentage of advertising-eligible views.
- Estimated page RPM.
- Estimated article-to-product click rate.
- Estimated product conversion rate.
- Average order value.
- Estimated gross profit per order.

Calculate:

- Monthly advertising revenue.
- Annual advertising revenue.
- Estimated article-assisted orders.
- Estimated article-assisted product revenue.
- Estimated product gross profit.
- Combined estimated advertising revenue and product gross profit.

Use adjustable illustrative assumptions.

Do not present projected values as actual business results.

Keep projections separate from financial records and order reporting.

### 16. Privacy and consent

Review existing BCN Shop privacy and cookie disclosures.

Identify proposed changes associated with:

- Google AdSense.
- Advertising cookies.
- Personalized and non-personalized advertising.
- Consent management.
- Consent withdrawal.
- Third-party data processing.
- Applicable regional requirements.
- Existing commerce analytics.

Coordinate with the Academy consent strategy where practical.

Keep the websites independently manageable.

Do not activate a consent provider or publish revised policies without approval.

Document expected costs and provider requirements.

Technical readiness does not constitute legal approval.

### 17. Search engine and Merchant Center preservation

Verify that advertising preparation does not adversely affect:

- Existing product URLs.
- Product metadata.
- Structured product data.
- Product images.
- Canonical URLs.
- Sitemap.
- Search indexing.
- Merchant Center product feeds.
- Product availability.
- Shipping information.
- Return policies.
- Checkout functionality.

Keep private drafts and testing pages out of public indexing.

Do not publish incomplete articles or placeholder content.

Preserve all existing Merchant Center functionality.

### 18. Commerce and inventory preservation

Do not modify existing:

- Product identifiers.
- Product prices.
- Inventory quantities.
- Seed pack options.
- Shipping rates.
- Discount codes.
- Customer records.
- Orders.
- Payment configuration.
- Checkout integrations.
- Etsy integration.
- Merchant Center feeds.
- Plant Scout subscription functionality.
- Plant Scout user records.
- Existing shared database functionality.

Verify the actual shared-service architecture before making changes.

Use fictional test records and isolated test environments where appropriate.

Do not place real orders or process real payments.

### 19. Educational article roadmap

Prepare a proposed editorial roadmap of 25 useful BCN Shop articles.

Prioritize topics that:

- Help customers successfully germinate purchased seeds.
- Answer common growing questions.
- Support native plant conservation.
- Connect naturally to existing BCN products.
- Demonstrate practical growing experience.
- Provide useful original information.

For each proposed article, include:

- Working title.
- Category.
- Intended audience.
- Customer question answered.
- Relevant existing products, if any.
- Seasonal relevance.
- Suggested original photographs or diagrams.
- Research and source requirements.
- Suggested publication priority.

Include subjects such as milkweed, chestnuts, elderberry, catalpa, pawpaw, native shrubs, seed stratification, greenhouse propagation and air-pruning containers.

Verify current product availability before identifying product relationships.

Prepare the roadmap only. Do not automatically generate or publish all 25 articles.

### 20. Testing and verification

Run applicable project tests and checks.

Verify:

- Existing shopping workflows remain functional.
- Existing product pages remain advertising-free.
- Cart and checkout remain advertising-free.
- Plant Scout remains advertising-free.
- Private article previews function.
- Article advertising opt-outs work.
- Advertising remains disabled.
- No live advertising network requests occur.
- No unauthorized tracking is introduced.
- Revenue calculations are correct.
- Administrative controls work.
- Desktop and mobile layouts remain usable.
- Existing catalog and inventory records remain unchanged.
- Existing customer and order records remain unchanged.
- Existing integrations remain functional.

Run lint, TypeScript and optimized build where applicable.

Report actual test results and outstanding limitations.

Do not claim unperformed hosted tests passed.

### 21. Deployment restrictions

Use a development branch and an existing suitable isolated testing environment.

If no safe testing environment exists, complete local implementation and verification and request approval before creating additional hosted infrastructure.

Do not deploy to the live Shop website.

Do not modify the production database.

Do not apply unapproved hosted migrations.

Do not purchase additional services.

Do not change the Academy application beyond recording Prompt 06 acceptance.

### 22. Final deliverables

Provide:

1. Existing BCN Shop capability audit.
2. Verified project and infrastructure inventory.
3. Article system capability assessment.
4. Advertising placement matrix.
5. Advertising exclusion matrix.
6. Advertising administration screenshots.
7. Desktop and mobile article previews.
8. Article-to-product integration evidence.
9. Analytics and commerce tracking assessment.
10. Revenue planning calculator.
11. Shared Academy and Shop AdSense configuration plan.
12. Privacy and consent requirements register.
13. Proposed 25-article editorial roadmap.
14. Test results and commerce data-preservation report.
15. Founder acceptance checklist.

Save the complete Prompt 07 assignment in the appropriate repository.

Update existing BCN Shop project documentation and the Academy design queue with the cross-project status.

Provide exact commit identifiers, branch names, pull request links and testing URLs where available.

### 23. Final restrictions and stopping point

Do not:

- Activate live advertising.
- Activate Google Auto ads.
- Create an AdSense account.
- Submit websites for AdSense approval.
- Introduce unauthorized tracking.
- Publish revised legal policies.
- Automatically publish articles.
- Modify live product data.
- Modify production DNS.
- Process real customer transactions.
- Change authentication architecture.
- Purchase services.
- Merge branches.
- Deploy to production.

Continue independently within the approved scope.

Escalate specific approval blockers while continuing unrelated safe work.

Stop for founder review.

Do not proceed to Prompt 11 or activate monetization without further founder approval.

Begin Prompt 07 now.