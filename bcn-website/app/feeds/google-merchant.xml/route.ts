import { buildGoogleMerchantFeed, MERCHANT_STOREFRONT_ORIGIN } from "@/lib/merchant-feed/feed";
import { getCatalogProducts } from "@/lib/merchant-feed/catalog-db";
import { getShippingRuntimeConfig } from "@/lib/merchant-feed/runtime";

export const dynamic = "force-dynamic";

export async function GET(_request: Request) {
  void _request;
  try {
    // Server-only attestation for the owner-approved 12 fee-zero offers.
    // Google per-product estimates are verified; whole-cart parity is not claimed.
    if (process.env.GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY !== "true") {
      throw new Error("Merchant account shipping is not ready.");
    }
    const [products, shipping] = await Promise.all([
      getCatalogProducts({ strict: true }), getShippingRuntimeConfig({ strict: true })
    ]);
    // The Merchant storefront is independent of the main site's SEO origin and
    // incoming Host. Never publish Square, preview or main-site product links.
    return new Response(buildGoogleMerchantFeed(products, MERCHANT_STOREFRONT_ORIGIN, shipping, { inStockOnly: true, approvedLaunchOnly: true }), {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" }
    });
  } catch {
    return new Response("Merchant feed temporarily unavailable.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "300" }
    });
  }
}
