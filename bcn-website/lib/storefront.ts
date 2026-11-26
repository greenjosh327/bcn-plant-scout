// BCN Shop is the sole commerce origin. The main BCN site remains the origin
// for articles, organization information and other non-commerce pages.
export const BCN_SHOP_ORIGIN = "https://shop.basecampnorthpa.com";
export const BCN_MAIN_ORIGIN = "https://basecampnorthpa.com";
export type BcnSiteOrigin = typeof BCN_MAIN_ORIGIN | typeof BCN_SHOP_ORIGIN;

// Trust only the actual request Host and the two explicit public sites. Never
// construct canonicals from forwarded headers, arbitrary hosts or environment URLs.
export function getBcnSiteOrigin(host: string | null): BcnSiteOrigin {
  return host?.toLowerCase().replace(/:443$/, "") === new URL(BCN_SHOP_ORIGIN).hostname ? BCN_SHOP_ORIGIN : BCN_MAIN_ORIGIN;
}

const shopInformationPaths = new Set(["/shipping", "/returns", "/returns-and-refunds", "/privacy-policy", "/terms", "/contact"]);
export function isShopCanonicalPath(path: string) {
  return path === "/shop" || path.startsWith("/shop/") || shopInformationPaths.has(path.replace(/\/$/, ""));
}
