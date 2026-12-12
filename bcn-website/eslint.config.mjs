import { FlatCompat } from '@eslint/eslintrc';
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
const config = [
  { ignores: ['.next/**', 'node_modules/**', 'artifacts/**', 'coverage/**', 'next-env.d.ts', '**/*.tsbuildinfo'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    // Only retained partial-SDK/VM test fixtures allow explicit any; other rules remain active.
    // No production file receives this exception.
    files: ['tests/canonical-storefront.test.ts', 'tests/native-berry-launch.test.ts', 'tests/payment-webhook-regression.test.ts', 'tests/shipping-label-admin.test.ts', 'tests/shipping-label-recovery.test.ts', 'tests/shipping-only-checkout.test.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
];
export default config;
