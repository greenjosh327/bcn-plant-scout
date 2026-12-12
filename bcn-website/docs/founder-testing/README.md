# BCN Shop founder testing — long-term environment

December 12, 2026. Infrastructure provisioned under the founder's approval of checkpoint 1877606. Prompt07 remains conditionally accepted as a local milestone; final hosted functionality and visual acceptance are pending.

- [Provisioned targets](provisioning.json) and [cost monitoring](COST_MONITOR.md).
- [Exact hosted migration approval package](MIGRATION_APPROVAL.md) and [SQL hashes](migration-manifest.json).
- [Founder identity approval workflow](IDENTITY_APPROVAL.md).
- [Protected manual Preview procedure and isolation gates](DEPLOYMENT.md).
- [ESLint repair and current checks](VERIFICATION.md).

Both projects are named **bcn-shop-founder-testing**. The Supabase project is healthy and empty; the Vercel project has no deployment, Git connection or custom domain. Only a nonsecret Preview profile flag is installed. No working website URL is claimed. This is a reusable environment, with no automatic expiry, collection, deployment, imports or publishing.

The shared root layout now supplies a prominent TEST ENVIRONMENT banner and suppresses its existing Google tag and first-party page-view component only in the explicit test profile. This does not yet prove complete isolation of every retained route. All integration and identity gates below must pass before deployment. No production or Academy database is reused.

**STOP: obtain separate approval for the exact migrations and founder identity workflow.** No hosted SQL, identity creation, membership, invitation or deployment has occurred.
