# Isolated founder identity — approval required

No hosted Auth user or bcn_admins membership exists. Shop has its own normal server-verified session and membership boundary; Academy identities, sessions, roles and MFA are not copied or modified. Vercel Authentication remains an independent outer gate. No credentials are stored in repository or approval documents.

Proposed workflow for founder approval:

1. Founder confirms which email address to use privately, and chooses either (A) founder-led creation of the new isolated identity using the service-owner dashboard and secure password setup, with no agent email; or (B) explicitly authorizes one test-account setup invitation after a protected setup URL is separately approved and available. Existing Academy email permission does not authorize a Shop invitation. Do not email a password or request codes.
2. Verify provider project dcpzupvqqzacviwgydsg before creation. Configure only approved test redirect origins after a protected setup origin is available. Do not alter production providers, recovery, MFA or public signup settings. Do not falsely mark email verified or bypass a challenge to bootstrap access.
3. Founder completes normal identity verification and password/MFA where required. Use independent test credentials; record only readiness and the new user's UUID, not tokens/passwords/recovery material.
4. Read back that verified identity in the isolated project. Bind that exact approved UUID to a separately reviewed parameterized bcn_admins insert, using provider operator privileges only on this test target. No existing role/account update. Expected result is exactly one founder-test membership. No membership write is authorized by infrastructure provisioning.
5. Test ordinary signed-out/normal-user denial and founder session access after refresh/sign-in; retain recovery access. A fresh founder test login is not yet verified. Any disposable normal-user identity also needs explicit setup approval; local transaction fixtures do not grant hosted account creation.

Owner-binding template, not executable until identity and UUID are approved:

```sql
begin;
-- Verify approved test project externally, exact UUID and verified identity first.
insert into public.bcn_admins(user_id) values (:approved_founder_test_uuid)
on conflict(user_id) do nothing;
commit;
```

The final UUID-bound statement and its hash will be saved after identity selection. If an online setup route is needed before these identity prerequisites can be met, request narrow approval for a protected bootstrap Preview; do not resolve the circular dependency by deploying without authorization. No authentication bypass, external email, user creation or role change has occurred.
