/** Explicit test-only profile; an unset production environment keeps its existing behavior. */
export function isShopFounderTesting(value = process.env.BCN_SHOP_ENVIRONMENT) {
  return value === 'founder-testing';
}
