# Full-project ESLint investigation and recommendation

December 12, 2026. Investigation only; no dependencies installed, package/lock/config files changed, source auto-fixes run or framework upgraded.

## Confirmed cause

Shop `package.json` runs `next lint`. Its lockfile resolves Next.js **15.5.20** and TypeScript **5.9.3**. There is no checked-in ESLint configuration, no `eslint` dependency/lock entry and no `eslint-config-next` dependency/lock entry. Current module-resolution checks confirm both packages are absent. Next's installed CLI explicitly deprecates `next lint`; without configuration it launches an interactive setup prompt rather than a reproducible CI check. The retained command log shows that exact prompt, not a source-code lint failure.

The previous supplemental check used existing Academy-installed tools read-only, not Academy application code or database services. Its ten-file pass is useful scoped evidence but is **not** a self-contained full-project Shop lint pass. Do not keep this dependency on an absolute Academy checkout.

## Compatible proposed repair

Use the ESLint CLI directly and commit a Shop-owned flat configuration and exact lockfile. Official [Next 15 ESLint guidance](https://nextjs.org/docs/15/app/api-reference/config/eslint) supports the Next/TypeScript presets through `FlatCompat`.

Read-only npm registry metadata verified:

| Package | Proposed exact version | Compatibility evidence |
| --- | --- | --- |
| `eslint` | `9.39.2` | Node >=21.1 supported; existing Node24 fits |
| `eslint-config-next` | `15.5.20` | Matches installed framework; peer ESLint ^7.23, ^8 or ^9, TypeScript >=3.3.1 |
| `@eslint/eslintrc` | `3.3.1` | Explicit compatibility-adapter dependency |

`eslint-config-next@15.5.20` depends on `@next/eslint-plugin-next@15.5.20`. Do not copy Academy's Next16 config or install an unpinned latest package. No Next/React upgrade is needed for this repair. Recheck exact package availability/peer metadata immediately before implementation.

Proposed `eslint.config.mjs` (not activated):

```js
import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  { ignores: ['.next/**', 'node_modules/**', 'artifacts/**', 'coverage/**', 'next-env.d.ts', '**/*.tsbuildinfo'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
];
```

Proposed package script: `"lint": "eslint . --max-warnings=0"`. This applies to the Shop project, including its maintained app/components/lib/scripts/tests, not the sibling Scout project. Add explicit environment/parser overrides only where maintained Node scripts or fixtures genuinely require them; do not silently ignore entire business-code directories.

## Implementation and validation after approval

1. Use a clean independent dependency checkout. Current Prompt07 `node_modules` is a junction to the original Shop checkout; **do not install through it** or mutate the unrelated original dependencies. Do not delete the linked target.
2. Install the three exact dev dependencies in that independent checkout and commit its generated lockfile. Run `npm ci` from the lock to prove repeatability.
3. Run the full proposed lint command once and save a baseline by file/rule. Its likely legacy findings are **unknown until executed**, not zero. Distinguish genuine errors from tooling configuration mistakes.
4. Fix only demonstrated, scoped defects. Type-only annotations, explicit typing and proven hook corrections need appropriate tests; do not rewrite checkout, inventory, content or order behavior merely to silence a rule. Any justified narrow suppression needs a reason; no blanket preset disable, arbitrary `any` sweep or silent baseline pass.
5. Re-run full lint, TypeScript, all application tests and optimized build, and focused UI/API tests for any actual application change. Preserve both Vercel branch guards. A configuration-only patch still needs a real CI-style noninteractive check.
6. Add the full lint command to the documented local/approved release checks. Do not activate a new scheduled job or paid CI service. A GitHub workflow change is a separate reviewable choice; no automation flag is enabled.

Acceptance: clean install from project-owned lock/config, noninteractive full-project command, exact findings resolved or explicitly reviewed, no Academy filesystem dependency, unchanged framework and retained commerce/application behavior. This investigation does not claim that the full-project lint defect is already fixed.
