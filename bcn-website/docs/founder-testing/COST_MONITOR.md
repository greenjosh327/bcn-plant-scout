# Project-level cost monitoring

Approved budget: USD10 compute + USD5 variable usage = USD15/month before tax. It is an operating budget, not an enforced provider ceiling. Setup fees USD0; new Vercel subscription/seat USD0 using existing Pro; no add-ons. Micro is confirmed USD0.01344/hour and accrues from creation on December12 at10:29:05Z: 720h USD9.6768, 730h USD9.8112, 744h USD9.99936 before rounding, credits, usage and tax. The provider's quote is USD10/month; this is not a guaranteed final invoice.

[Live initial snapshot](usage-baseline.json) records actual shared allowances and test-project observations. Team credit and organization quotas are shared; do not reserve or attribute them wholly to this project. Test-project compute has not yet appeared in delayed counters; it is not free. Existing shared compute activity is not this project's measured bill.

## Manual operating procedure

Before/after each manual deployment and weekly while active, an operator reviews only these project filters and appends date, cycle, reported compute/usage, estimated unreported accrual and remaining budget to this journal. No scheduled task or outbound alert is enabled.

- Vercel: https://vercel.com/greenjosh327s-projects/bcn-shop-founder-testing/usage
- Supabase: https://supabase.com/dashboard/org/eqwmkjdcyvwedqjkcbby/usage?projectRef=dcpzupvqqzacviwgydsg

Read the project label before recording. Never use all-project totals as test cost. Review both monetary totals and the meters drawing from shared allowances. If project monetary allocation is unavailable, record unavailable and hold further resource-generating work until reconciled; estimate Micro separately from elapsed hours, clearly labeled estimate.

Operational thresholds: at USD3 incremental variable usage, review and reduce test activity; at USD5 variable or USD15 total estimated/month, stop new test resource activity and seek founder direction. Counters can lag and this cannot guarantee a spending ceiling. No shared auto-pause or organization spending control is changed. Test-only suspension requires a specific authorized provider action and does not affect production. No automatic suspension is installed.

Initial journal: December12,2026 — Vercel test project No Usage Data; Supabase test noncompute counters0, compute not reported yet. Shared Vercel USD6.34/20 credit used (USD13.66 remaining), USD0 on-demand. Shared Supabase quotas below limits, existing spend cap on and unchanged. See snapshot for numeric quotas.

Published plan context (not a substitute for live usage): [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase), [compute billing](https://supabase.com/docs/guides/platform/manage-your-usage/compute), [Vercel Pro](https://vercel.com/docs/plans/pro-plan). No additional paid monitoring is proposed.
