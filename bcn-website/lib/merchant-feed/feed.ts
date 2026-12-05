import { APPROVED_OFFER_IDS } from "./approved-scope";
import { createHash } from "node:crypto";
import { getVariationKey } from "../cart";
import { getProductAvailableInventory } from "./inventory";
import { getPrimaryProductImage } from "./product-images";
import { prependProductProvenance } from "../product-provenance";
import { productToShippingCartItem } from "./cart-items";
import { buildPackagePlan } from "../shipping/package-builder";
import { evaluateShippingRules } from "../shipping/rules";
import type { ShippingPackagePreset, ShippingSettings } from "../shipping/types";
import type { Product, ProductVariation } from "./types";
import { LEGACY_FEED_VARIANTS } from "./google-merchant-legacy-ids";
import { BCN_SHOP_ORIGIN } from "../storefront";

export const MERCHANT_STOREFRONT_ORIGIN = BCN_SHOP_ORIGIN;

export type MerchantShippingConfig = { settings: ShippingSettings; packagePresets: ShippingPackagePreset[] };
export type MerchantShippingLabel = "bcn_usps_ground_fee_0" | "bcn_usps_ground_fee_200";
export type MerchantOffer = {
  id: string; productId: string; variantId?: string; title: string; description: string;
  url: string; imageUrl: string; price: number; inventory: number;
  customLabels?: Product["merchantCustomLabels"];
  productHighlights?: Product["merchantProductHighlights"];
  shippingLabel: MerchantShippingLabel;
  shippingWeightOz: number; shippingLengthIn: number; shippingWidthIn: number; shippingHeightIn: number;
};
export type MerchantExclusion = { productId: string; variantId?: string; reason: string };

export function getGoogleMerchantFeedProducts(products: Product[]) {
  // Preserve the existing seeds-only scope. Evaluate stock per offer below.
  return products.filter(product => product.active && product.category === "Seeds")
    .sort((a, b) => a.id.localeCompare(b.id));
}

function representativeImage(product: Product, siteUrl: string) {
  // Match the landing page primary image rather than substituting a gallery image.
  const image = getPrimaryProductImage(product);
  // Historic storage folders contain former product slugs (including "bareroot").
  // Evaluate the actual filename and alt text, not a parent folder's old sale type.
  const filename = image.url.split("/").at(-1) ?? "";
  const text = `${filename} ${image.altText}`;
  if (image.isFallback || /placeholder|scout-seedling-tray|coming[-_ ]soon|starter image|promotions?\/|giveaway|bareroot|bare[- ]root|live plant|starter tree/i.test(text)) return null;
  try {
    const url = new URL(image.url, `${siteUrl}/`);
    if (url.protocol !== "https:" || url.username || url.password || /\/object\/(?:sign|authenticated)\//i.test(url.pathname) || url.search) return null;
    return url.href;
  } catch { return null; }
}

export function getMerchantOfferId(product: Product, variant?: ProductVariation) {
  if (!variant) return product.id;
  if (!variant.id) return null;
  if (LEGACY_FEED_VARIANTS[product.id] === variant.id && product.id.length <= 50) return product.id;
  return `bcnv_${createHash("sha256").update(JSON.stringify([product.id, variant.id])).digest("hex").slice(0, 40)}`;
}

export function getGoogleMerchantOffers(products: Product[], siteUrl: string, config: MerchantShippingConfig) {
  // Initial account policies cover a $0 handling fee and only $0/$2 product
  // surcharges. A changed handling fee requires policy review, not a silent feed.
  if (config.settings.handlingFeeCents !== 0) throw new Error("Merchant account handling policy requires review.");
  const origin = new URL(siteUrl);
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.search || origin.hash || origin.pathname !== "/") throw new Error("Invalid Merchant storefront URL.");
  const baseUrl = origin.origin;
  const offers: MerchantOffer[] = [];
  const excluded: MerchantExclusion[] = [];
  const productIds = new Set<string>();
  const offerIds = new Set<string>();
  for (const product of products) {
    if (productIds.has(product.id)) throw new Error("Duplicate catalog product ID.");
    productIds.add(product.id);
  }
  for (const product of getGoogleMerchantFeedProducts(products)) {
    const imageUrl = representativeImage(product, baseUrl);
    const exclude = (reason: string, variant?: ProductVariation) => excluded.push({ productId: product.id, variantId: variant?.id, reason });
    if (!imageUrl) { exclude("Primary image requires review"); continue; }
    const variants = product.variations ?? [];
    if (!variants.length && (product.hasVariants || typeof LEGACY_FEED_VARIANTS[product.id] === "string")) { exclude("No active variants; do not reassign a legacy offer", undefined); continue; }
    const variantIds = new Set<string>();
    for (const variant of variants) {
      if (variant.id && variantIds.has(variant.id)) throw new Error("Duplicate catalog variant ID.");
      if (variant.id) variantIds.add(variant.id);
    }
    for (const variant of variants.length ? variants : [undefined]) {
      if (variant?.active === false) { exclude("Inactive variant", variant); continue; }
      const id = getMerchantOfferId(product, variant);
      const price = variant?.price ?? product.price;
      if (!id || id.length > 50 || !id.trim()) { exclude("Missing or unsupported stable offer ID", variant); continue; }
      if (!Number.isFinite(price) || price <= 0 || !product.slug) { exclude("Invalid price or landing page", variant); continue; }
      const items = [productToShippingCartItem(product, 1, variant ? getVariationKey(variant) : undefined)];
      const plan = buildPackagePlan(items, config.packagePresets, config.settings);
      const rules = evaluateShippingRules(items, plan, config.settings, Math.round(price * 100));
      // This confirms checkout eligibility; the fallback amount is NOT a price
      // to advertise. Account-level carrier policies calculate the Google rate.
      const shipping = rules.availableMethods.find(method =>
        method.methodCode === "usps_ground_advantage" && method.trackingIncluded && method.checkoutSupported
        && Number.isSafeInteger(method.amountCents) && method.amountCents! >= 0
      );
      if (plan.errors.length || !shipping || !rules.hasShippablePhysicalItems) { exclude("No checkout-supported USPS Ground Advantage shipping", variant); continue; }
      if (plan.packages.length !== 1) { exclude("Account shipping requires one package per offer", variant); continue; }
      const pkg = plan.packages[0];
      if (![pkg.weightOz, pkg.lengthIn, pkg.widthIn, pkg.heightIn].every(value => Number.isFinite(value) && value > 0)) {
        exclude("Invalid checkout package measurements", variant); continue;
      }
      const surcharge = items[0].shippingSurchargeCents;
      const shippingLabel: MerchantShippingLabel | null = surcharge === 0 ? "bcn_usps_ground_fee_0" : surcharge === 200 ? "bcn_usps_ground_fee_200" : null;
      if (!shippingLabel) { exclude("Product surcharge has no approved account shipping label", variant); continue; }
      if (offerIds.has(id)) throw new Error("Duplicate Merchant offer ID.");
      offerIds.add(id);
      const url = new URL(`/shop/product/${product.slug}`, baseUrl);
      if (variant) url.searchParams.set("variant", getVariationKey(variant));
      offers.push({
        id, productId: product.id, variantId: variant?.id,
        title: `${product.name}${variant ? ` — ${variant.name}` : ""}`.slice(0, 150),
        description: cleanDescription(prependProductProvenance(product, product.description || product.growingNotes || product.name)),
        customLabels: product.merchantCustomLabels,
        productHighlights: product.merchantProductHighlights,
        url: url.href, imageUrl, price, inventory: getProductAvailableInventory(product, variant),
        shippingLabel,
        // Match the package plan and the minimums used by the Shippo adapter.
        shippingWeightOz: Math.max(pkg.weightOz, 0.1), shippingLengthIn: Math.max(pkg.lengthIn, 0.01),
        shippingWidthIn: Math.max(pkg.widthIn, 0.01), shippingHeightIn: Math.max(pkg.heightIn, 0.01)
      });
    }
  }
  return { offers, excluded };
}

export type MerchantFeedOptions = { inStockOnly?: boolean; returnPolicyLabel?: string; approvedLaunchOnly?: boolean };
export function buildGoogleMerchantFeed(products: Product[], siteUrl: string, config: MerchantShippingConfig, options: MerchantFeedOptions = {}) {
  if (options.returnPolicyLabel && !/^[a-zA-Z0-9_-]{1,50}$/.test(options.returnPolicyLabel)) throw new Error("Invalid return policy label.");
  const { offers } = getGoogleMerchantOffers(products, siteUrl, config);
  const items = offers.filter(offer => (!options.inStockOnly || offer.inventory > 0) && (!options.approvedLaunchOnly || (APPROVED_OFFER_IDS.has(offer.id) && offer.shippingLabel === "bcn_usps_ground_fee_0"))).map(offer => `    <item>
      <g:id>${escapeXml(offer.id)}</g:id>
      <g:title>${escapeXml(offer.title)}</g:title>
      <g:description>${escapeXml(offer.description)}</g:description>
      <g:link>${escapeXml(offer.url)}</g:link>
      <g:image_link>${escapeXml(offer.imageUrl)}</g:image_link>
      <g:availability>${offer.inventory > 0 ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${offer.price.toFixed(2)} USD</g:price>
      <g:condition>new</g:condition>
      <g:brand>Base Camp North</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>Seeds</g:product_type>
      <g:google_product_category>543562</g:google_product_category>
${options.returnPolicyLabel ? `      <g:return_policy_label>${escapeXml(options.returnPolicyLabel)}</g:return_policy_label>` : ""}
      <g:shipping_label>${offer.shippingLabel}</g:shipping_label>
      <g:shipping_weight>${offer.shippingWeightOz} oz</g:shipping_weight>
      <g:shipping_length>${offer.shippingLengthIn} in</g:shipping_length>
      <g:shipping_width>${offer.shippingWidthIn} in</g:shipping_width>
      <g:shipping_height>${offer.shippingHeightIn} in</g:shipping_height>${buildProductMetadataXml(offer)}
    </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Base Camp North Shop</title>
    <link>${escapeXml(new URL(siteUrl).origin)}</link>
    <description>Base Camp North native seeds and nursery products.</description>
${items.join("\n")}
  </channel>
</rss>
`;
}

function buildProductMetadataXml(offer: MerchantOffer) {
  const labels = (offer.customLabels ?? []).slice(0, 5).map((label, index) =>
    optionalTextElement(`custom_label_${index}`, label)
  );
  const highlights = (offer.productHighlights ?? []).map(highlight =>
    optionalTextElement("product_highlight", highlight)
  );
  return [...labels, ...highlights].join("");
}

function optionalTextElement(tag: string, value: string | null) {
  const content = escapeXml(value ?? "").trim();
  return content ? `\n      <g:${tag}>${content}</g:${tag}>` : "";
}

function cleanDescription(value: string) {
  // Catalog marketing copy stays on the storefront. Google descriptions should
  // describe this item, without the appended store-wide free-gift promotion.
  const productCopy = value.split(/(?:🎁\s*)?FREE MILKWEED SEEDS WITH EVERY ORDER!?/i)[0];
  return productCopy.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 5000);
}
function escapeXml(value: string) {
  return value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
