import assert from 'node:assert/strict';
import test from 'node:test';
import { isShopFounderTesting } from '../lib/test-environment';

test('test profile requires its explicit value; ordinary production stays unchanged', () => {
  assert.equal(isShopFounderTesting('founder-testing'), true);
  for (const value of ['', 'production', 'true', 'local']) assert.equal(isShopFounderTesting(value), false);
});

test('unset test profile cannot silently activate a testing environment', () => {
  const previous = process.env.BCN_SHOP_ENVIRONMENT;
  try { delete process.env.BCN_SHOP_ENVIRONMENT; assert.equal(isShopFounderTesting(), false); }
  finally { if (previous === undefined) delete process.env.BCN_SHOP_ENVIRONMENT; else process.env.BCN_SHOP_ENVIRONMENT = previous; }
});
