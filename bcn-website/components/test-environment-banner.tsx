import React from 'react';
import { isShopFounderTesting } from '@/lib/test-environment';

export function TestEnvironmentBanner() {
  if (!isShopFounderTesting()) return null;
  return <aside aria-label="Test environment" role="note" className="border-b-2 border-rust bg-amber-100 px-4 py-3 text-center font-bold text-pine">
    TEST ENVIRONMENT — Fictional data. No live orders, payments or shipping.
  </aside>;
}
