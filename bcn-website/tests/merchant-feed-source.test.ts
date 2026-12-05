import { APPROVED_OFFER_IDS } from "../lib/merchant-feed/approved-scope";
import { createHash } from "node:crypto";
// Test-only catalog identities; production scope remains the twelve reviewed IDs.
APPROVED_OFFER_IDS.add("p");
APPROVED_OFFER_IDS.add("bcnv_"+createHash("sha256").update(JSON.stringify(["p","v100"])).digest("hex").slice(0,40));
import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { getCatalogProducts } from "../lib/merchant-feed/catalog-db";
import { getShippingRuntimeConfig, validateMerchantShippingConfig } from "../lib/merchant-feed/runtime";
import { GET } from "../app/feeds/google-merchant.xml/route";

const settings = {
  id: "default", economy_seed_mail_enabled: true, flat_rate_fallback_enabled: true,
  ground_advantage_enabled: true, priority_mail_enabled: true, priority_mail_express_enabled: true,
  economy_seed_mail_cents: 231, handling_fee_cents: 0, local_pickup_cents: 0,
  tracked_seed_fallback_cents: 549, cutting_small_plant_fallback_cents: 999,
  max_seed_packets_per_economy_envelope: 12, max_economy_envelope_weight_oz: 1,
  free_shipping_threshold_cents: null
};
const preset = { id: "env", name: "Envelope", code: "seed_envelope_4x6", active: true, sort_order: 1,
  length_in: 6, width_in: 4, height_in: 0.25, empty_weight_oz: 1, maximum_weight_oz: 1, allowed_shipping_classes: ["seed_envelope"] };
const rawProduct = { id: "p", slug: "real-seeds", name: "Real Seeds", category: "Seeds", active: true,
  price: 5.99, inventory: 7, sold_out: false, shipping_enabled: true, shipping_class: "seed_envelope", packed_weight_oz: 0.1, preferred_package_id: "env" };
type Rows = Record<string, Record<string, unknown>[]>;
function source(t: TestContext, overrides: Rows = {}, fail?: string, cap = 1000, countOffset = 0) {
  const keys = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SITE_URL", "GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY"];
  const before = keys.map(key => process.env[key]);
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://feed-test.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-public-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
  process.env.NEXT_PUBLIC_SITE_URL = "https://shop.basecampnorthpa.com";
  process.env.GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY = "true";
  t.after(() => keys.forEach((key, i) => { if (before[i] === undefined) delete process.env[key]; else process.env[key] = before[i]; }));
  const tables: Rows = { products: [rawProduct], product_variants: [], product_images: [{ id: "im", product_id: "p", public_url: "https://images.example.com/seeds.jpg", alt_text: "Real seeds", is_primary: true }], bundle_components: [], shipping_settings: [settings], shipping_package_presets: [preset], ...overrides };
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    assert.equal(request.method, "GET", "feed source must never write");
    const url = new URL(request.url);
    const table = url.pathname.split("/").at(-1)!;
    if (table === fail) return new Response(JSON.stringify({ message: "private database error" }), { status: 500, headers: { "Content-Type": "application/json" } });
    const all = tables[table];
    assert.ok(all, `unexpected table ${table}`);
    if (table === "shipping_settings") return Response.json(all[0] ?? null);
    const start = Number(url.searchParams.get("offset") ?? 0);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 1000), cap);
    const rows = all.slice(start, start + limit);
    return new Response(JSON.stringify(rows), { headers: { "Content-Type": "application/json", "Content-Range": `${start}-${start + rows.length - 1}/${all.length + countOffset}` } });
  });
}

for (const table of ["products", "product_variants", "product_images", "bundle_components"]) {
  test(`strict feed fails closed when ${table} fails, instead of sample data`, async t => {
    source(t, {}, table);
    await assert.rejects(getCatalogProducts({ strict: true }), /unavailable/);
    const result = await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml"));
    assert.equal(result.status, 503);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.doesNotMatch(await result.text(), /private database|<item>|sample/i);
  });
}

test("strict loader paginates using actual returned rows and retains inactive-variant identity", async t => {
  source(t, { products: [rawProduct, { ...rawProduct, id: "p2" }], product_variants: [{ id: "v", product_id: "p", active: false, price: 2, inventory: 999 }] }, undefined, 1);
  const products = await getCatalogProducts({ strict: true });
  assert.equal(products.length, 2);
  assert.equal(products[0].hasVariants, true);
  assert.deepEqual(products[0].variations, []);
});

test("strict loader maps stock flags and consumption using parent seed units", async t => {
  source(t, { product_variants: [{ id: "v", product_id: "p", active: true, sold_out: false, name: "100 Seeds", packs_consumed: 4, price: 12, inventory: 999 }, { id: "v2", product_id: "p", active: true, sold_out: true, name: "25 Seeds", price: 5 }] });
  const [p] = await getCatalogProducts({ strict: true });
  assert.equal(p.variations![0].inventory, 1);
  assert.equal(p.variations![1].inventory, 0);
  assert.equal(p.variations![1].soldOut, true);
});

test("strict loader rejects incomplete pagination rather than publishing a partial feed", async t => {
  source(t, {}, undefined, 1000, 1);
  await assert.rejects(getCatalogProducts({ strict: true }), /incomplete/);
});

test("strict loader rejects duplicate rows across pages", async t => {
  source(t, { products: [rawProduct, rawProduct] }, undefined, 1);
  await assert.rejects(getCatalogProducts({ strict: true }), /Duplicate/);
});

test("real empty catalog is valid, missing configuration is not", async t => {
  source(t, { products: [] });
  assert.deepEqual(await getCatalogProducts({ strict: true }), []);
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  await assert.rejects(getCatalogProducts({ strict: true }), /configuration/);
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  await assert.rejects(getShippingRuntimeConfig({ strict: true }), /unavailable/);
});

for (const table of ["shipping_settings", "shipping_package_presets"]) {
  test(`strict shipping rejects ${table} failure`, async t => {
    source(t, {}, table);
    await assert.rejects(getShippingRuntimeConfig({ strict: true }));
    assert.equal((await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml"))).status, 503);
  });
}

test("shipping rates cannot default from incomplete/malformed configuration", () => {
  validateMerchantShippingConfig(settings, [preset]);
  for (const patch of [{ economy_seed_mail_cents: null }, { handling_fee_cents: -1 }, { economy_seed_mail_enabled: undefined }, { free_shipping_threshold_cents: undefined }]) {
    assert.throws(() => validateMerchantShippingConfig({ ...settings, ...patch }, [preset]));
  }
  assert.throws(() => validateMerchantShippingConfig(settings, [{ ...preset, length_in: null }]));
});

test("route returns variant XML using real catalog and runtime shipping contract", async t => {
  source(t, {
    products: [{
      ...rawProduct,
      merchant_custom_labels: ["Seed & Soil", " ", null, `Grower's <Select>`, "Native", "Extra slot"],
      merchant_product_highlights: [`Suited to "sun & shade"`, "Grown in Pennsylvania\u0001\uFFFE", " ", null]
    }],
    product_variants: [{ id: "v100", product_id: "p", active: true, sold_out: false, name: "100 Seeds", packs_consumed: 4, price: 12, inventory: 999 }]
  });
  const result = await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml"));
  assert.equal(result.status, 200);
  assert.match(result.headers.get("content-type")!, /application\/xml/);
  const xml = await result.text();
  assert.match(xml, /variant=v100/);
  assert.match(xml, /<g:price>12.00 USD/);
  assert.match(xml, /<g:shipping_label>bcn_usps_ground_fee_0/);
  assert.match(xml, /<g:shipping_weight>1 oz/);
  assert.doesNotMatch(xml, /<g:shipping>|5\.49 USD|2\.31 USD/);
  assert.match(xml, /<g:availability>in_stock/);
  assert.deepEqual([...xml.matchAll(/<g:custom_label_(\d)>(.*?)<\/g:custom_label_\1>/g)].map(match => match.slice(1)), [
    ["0", "Seed &amp; Soil"], ["3", "Grower&apos;s &lt;Select&gt;"], ["4", "Native"]
  ]);
  assert.deepEqual([...xml.matchAll(/<g:product_highlight>(.*?)<\/g:product_highlight>/g)].map(match => match[1]), [
    "Suited to &quot;sun &amp; shade&quot;", "Grown in Pennsylvania"
  ]);
  assert.equal((xml.match(/<item>/g) ?? []).length, 1);
});

test("readiness is server-only, defaults OFF, and blocks feed/XML and database reads", async t => {
  source(t);
  t.mock.method(globalThis, "fetch", async () => { assert.fail("disabled feed must not access the database or carrier APIs"); });
  for (const flag of [undefined, "", "false", "FALSE", "TRUE", "1", " true "]) {
    if (flag === undefined) delete process.env.GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY;
    else process.env.GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY = flag;
    const result = await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml?GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY=true", { headers: { "GOOGLE_MERCHANT_ACCOUNT_SHIPPING_READY": "true" } }));
    assert.equal(result.status, 503);
    assert.equal(result.headers.get("cache-control"), "no-store");
    assert.equal(result.headers.get("retry-after"), "300");
    assert.equal(await result.text(), "Merchant feed temporarily unavailable.");
  }
});

test("ready route holds surcharge offers out of approved launch", async t => {
  const padded = { ...preset, id: "padded", code: "small_padded_mailer", length_in: 9, width_in: 6, height_in: 0.75, empty_weight_oz: 0.6, maximum_weight_oz: 16, allowed_shipping_classes: ["seed_package"] };
  source(t, { products: [{ ...rawProduct, shipping_class: "seed_package", packed_weight_oz: 6, preferred_package_id: "padded", shipping_surcharge_cents: 200 }], shipping_package_presets: [padded] });
  const result = await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml"));
  assert.equal(result.status, 200);
  const xml = await result.text();
  assert.equal((xml.match(/<item>/g)||[]).length,0);
  assert.doesNotMatch(xml, /<g:shipping>|fee_200/);
});

test("production feed links always target BCN Shop regardless of request host or general site URL", async t => {
  source(t);
  for (const site of ["https://basecampnorth-pa.square.site", "https://basecampnorthpa.com", "https://preview.example.com"]) {
    process.env.NEXT_PUBLIC_SITE_URL = site;
    const response = await GET(new Request("https://untrusted.example.com/feeds/google-merchant.xml"));
    assert.equal(response.status, 200);
    const xml = await response.text();
    assert.match(xml, /<g:link>https:\/\/shop\.basecampnorthpa\.com\/shop\/product\/real-seeds<\/g:link>/);
    assert.match(xml, /<link>https:\/\/shop\.basecampnorthpa\.com<\/link>/);
    assert.doesNotMatch(xml, /square\.site|preview\.example|untrusted\.example/);
    assert.doesNotMatch(xml, /<g:(?:custom_label_|product_highlight)/);
  }
});

test("changed account handling assumptions fail closed even when readiness flag is true", async t => {
  source(t, { shipping_settings: [{ ...settings, handling_fee_cents: 25 }] });
  const result = await GET(new Request("https://shop.basecampnorthpa.com/feeds/google-merchant.xml"));
  assert.equal(result.status, 503);
  assert.equal(await result.text(), "Merchant feed temporarily unavailable.");
});

test('launch route publishes only currently available offers after readiness',async t=>{
  source(t,{products:[rawProduct,{...rawProduct,id:'sold',slug:'sold-seeds',sold_out:true}],product_images:[{id:'one',product_id:'p',public_url:'https://images.example.com/seeds.jpg',alt_text:'Real seeds',is_primary:true},{id:'two',product_id:'sold',public_url:'https://images.example.com/sold.jpg',alt_text:'Real seeds',is_primary:true}]});
  const response=await GET(new Request('https://shop.basecampnorthpa.com/feeds/google-merchant.xml'));
  assert.equal(response.status,200);const xml=await response.text();assert.equal((xml.match(/<item>/g)??[]).length,1);assert.doesNotMatch(xml,/sold-seeds|out_of_stock/);
});
