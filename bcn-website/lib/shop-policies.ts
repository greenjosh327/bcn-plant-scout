import { BCN_SHOP_ORIGIN } from "./storefront";
import { buildPageMetadata } from "./seo";

export const shopPolicyLinks = [
  { label: "Shipping information", path: "/shipping" },
  { label: "Returns & refunds", path: "/returns" },
  { label: "Privacy policy", path: "/privacy-policy" },
  { label: "Terms & conditions", path: "/terms" },
  { label: "Contact BCN", path: "/contact" }
] as const;

export function shopPolicyUrl(path: string) {
  return new URL(path, BCN_SHOP_ORIGIN).href;
}

// Owner approved publication of the Shop policies on November 14, 2026.
export const SHOP_POLICY_REVIEW_REQUIRED = false;

export function buildShopPolicyMetadata(title: string, description: string, path: string, draft = SHOP_POLICY_REVIEW_REQUIRED) {
  const base = buildPageMetadata({title,description,path});
  const canonical = shopPolicyUrl(path);
  return {...base,alternates:{canonical},openGraph:{...base.openGraph,url:canonical},robots:{index:!draft,follow:true}};
}
