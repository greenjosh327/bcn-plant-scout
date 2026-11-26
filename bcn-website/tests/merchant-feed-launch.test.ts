import assert from "node:assert/strict";
import test from "node:test";
import { buildGoogleMerchantFeed, getGoogleMerchantOffers, getMerchantOfferId } from "@/lib/merchant-feed/feed";
import { DEFAULT_PACKAGE_PRESETS, DEFAULT_SHIPPING_SETTINGS } from "@/lib/shipping/config";
import { getProductAvailableInventory, validateCartInventory } from "@/lib/merchant-feed/inventory";
import type { ProductVariation, BundleComponent } from "@/lib/merchant-feed/types";
import type { Product } from "@/lib/merchant-feed/types";

function product(overrides: Partial<Product>): Product {
  return {
    id: "prod_test",
    slug: "prairifire-crabapple-seeds",
    name: "Prairifire Crabapple Seeds",
    scientificName: "Malus",
    commonName: "Crabapple",
    category: "Seeds",
    description: "Seed packet for wildlife plantings.",
    price: 5,
    inventory: 2,
    featured: true,
    active: true,
    images: ["/images/test.webp"],
    plantType: "",
    nativeStatus: "",
    hardinessZones: "",
    sunlight: "",
    soil: "",
    height: "",
    spread: "",
    bloomTime: "",
    wildlifeBenefits: "",
    pollinatorBenefits: "",
    hostSpecies: "",
    shippingNotes: "",
    growingNotes: "",
    localPickup: true,
    ships: true,
    shippingEnabled: true,
    shippingClass: "seed_envelope",
    packedWeightOz: 0.1,
    preferredPackageId: "preset_seed_envelope_4x6",
    tags: [],
    createdAt: "",
    updatedAt: "",
    ...overrides
  };
}

const config = { settings: { ...DEFAULT_SHIPPING_SETTINGS, economySeedMailCents: 247 }, packagePresets: DEFAULT_PACKAGE_PRESETS };
const site = "https://shop.basecampnorthpa.com/";
const variant = (overrides: Partial<ProductVariation> = {}): ProductVariation => ({ id: "v25", name: "25 Seeds", sku: "25", price: 5.99, inventory: 999, packsConsumed: 1, ...overrides });
const offers = (p: Product, shipping = config) => getGoogleMerchantOffers([p], site, shipping);

test("Google Merchant feed retains product data and emits account-shipping attributes without price overrides", () => {
  const feed = buildGoogleMerchantFeed([
    product({
      id: "prod_honey",
      slug: "honey-locust-seeds-fast-growing-tree-deer-food-wildlife-permaculture",
      name: "Honey Locust Seeds",
      price: 5.99,
      inventory: 0
    }),
    product({
      id: "prod_other",
      slug: "staghorn-sumac-seeds",
      name: "Staghorn Sumac Seeds"
    }),
    product({
      id: "prod_crabapple",
      slug: "prairifire-crabapple-seeds",
      name: "Prairifire Crabapple Seeds"
    }),
    product({
      id: "prod_planter",
      slug: "raised-planter-cedar",
      name: "Raised Planter",
      category: "Plants",
      price: 100
    })
  ], site, config);

  assert.match(feed, /<rss version="2.0"/);
  assert.match(feed, /Honey Locust Seeds/);
  assert.match(feed, /<g:availability>out_of_stock<\/g:availability>/);
  assert.match(feed, /Prairifire Crabapple Seeds/);
  assert.match(feed, /Staghorn Sumac Seeds/);
  assert.doesNotMatch(feed, /Raised Planter/);
  assert.match(feed, /Small-batch seeds gathered, cleaned, processed, and packed by Base Camp North in Pennsylvania/);
  assert.match(feed, /<g:price>5.99 USD<\/g:price>/);
  assert.match(feed, /<g:shipping_label>bcn_usps_ground_fee_0<\/g:shipping_label>/);
  assert.match(feed, /<g:shipping_weight>1 oz<\/g:shipping_weight>/);
  assert.match(feed, /<g:shipping_length>6 in<\/g:shipping_length>/);
  assert.match(feed, /<g:shipping_width>4 in<\/g:shipping_width>/);
  assert.match(feed, /<g:shipping_height>0.25 in<\/g:shipping_height>/);
  assert.doesNotMatch(feed, /<g:shipping>|<g:service>|2\.47 USD|5\.49 USD/);
  assert.match(feed, /https:\/\/shop.basecampnorthpa.com\/shop\/product\/prairifire-crabapple-seeds/);
});

test("variants use their price, explicit landing selection, and shared seed-pack stock", () => {
  const p = product({ inventory: 7, variations: [variant(), variant({ id: "v100", name: "100 Seeds", price: 15, packsConsumed: 4 })] });
  const result = offers(p).offers;
  assert.deepEqual(result.map(o => [o.price, o.inventory]), [[5.99, 7], [15, 1]]);
  assert.equal(new URL(result[1].url).searchParams.get("variant"), "v100");
  assert.notEqual(result[0].id, result[1].id);
  assert.equal(offers({ ...p, variations: [...p.variations!].reverse() }).offers[1].id, result[0].id);
});

test("legacy parent offer is pinned, including when sold out, reordered or repriced", () => {
  const legacy = variant({ id: "var_common-milkweed-25-2026" });
  const p = product({ id: "prod_common-milkweed-seeds", variations: [legacy, variant({ id: "v-other" })] });
  assert.equal(getMerchantOfferId(p, legacy), p.id);
  assert.equal(getMerchantOfferId(p, { ...legacy, price: 77, inventory: 0 }), p.id);
  assert.notEqual(getMerchantOfferId(p, p.variations![1]), p.id);
  assert.equal(offers({ ...p, soldOut: true }).offers[0].inventory, 0);
  assert.equal(offers({ ...p, variations: [] }).offers.length, 0);
});

test("sold_out overrides raw positive counts and blocks checkout inventory validation", () => {
  const p = product({ inventory: 50, soldOut: true });
  assert.equal(offers(p).offers[0].inventory, 0);
  assert.equal(validateCartInventory([{ product: p, quantity: 1 }]).valid, false);
  assert.equal(offers(product({ variations: [variant({ soldOut: true })] })).offers[0].inventory, 0);
  assert.equal(offers(product({ variations: [variant({ active: false })] })).offers.length, 0);
  assert.equal(offers(product({ hasVariants: true, variations: [] })).offers.length, 0);
  assert.equal(offers(product({ active: false })).offers.length, 0);
});

test("bundle stock follows limiting components, missing/flagged components and ignores cached totals", () => {
  const componentProduct = product({ inventory: 7 });
  const c: BundleComponent = { id: "c", bundleProductId: "b", componentProductId: componentProduct.id, packsConsumed: 3, sortOrder: 1, componentProduct };
  const p = product({ productType: "bundle", bundleComponents: [c], bundleAvailability: { available: 999, limitingComponents: [] } });
  assert.equal(offers(p).offers[0].inventory, 2);
  assert.equal(getProductAvailableInventory({ ...p, bundleComponents: [{ ...c, componentProduct: undefined }] }), 0);
  assert.equal(getProductAvailableInventory({ ...p, bundleComponents: [{ ...c, componentProduct: { ...componentProduct, soldOut: true } }] }), 0);
  assert.equal(getProductAvailableInventory({ ...p, bundleComponents: [{ ...c, componentVariantId: "missing" }] }), 0);
});

test("unusable and nonrepresentative primary images are excluded", () => {
  for (const url of ["/images/scout-seedling-tray.webp", "/placeholder.jpg", "/product-images/promotions/milkweed-giveaway.png", "http://example.com/photo.jpg", "https://example.com/storage/v1/object/sign/product-images/photo.jpg?token=secret"]) {
    assert.equal(offers(product({ images: [url] })).offers.length, 0, url);
  }
  for (const altText of ["Starter image; actual seed photos coming soon", "Bare root nursery tree", "Free milkweed giveaway"]) {
    assert.equal(offers(product({ imageDetails: [{ url: "/real.jpg", altText, isPrimary: true }] })).offers.length, 0);
  }
  assert.equal(offers(product({ images: [] })).offers.length, 0);
  assert.equal(offers(product({ images: ["/real-product.jpg"] })).offers.length, 1);
});

test("only approved zero/$2 surcharge labels are emitted; changed handling requires policy review", () => {
  assert.equal(offers(product({})).offers[0].shippingLabel, "bcn_usps_ground_fee_0");
  assert.equal(offers(product({ shippingSurchargeCents: 200 })).offers[0].shippingLabel, "bcn_usps_ground_fee_200");
  for (const surcharge of [80, 100, 201, 300]) {
    const result = offers(product({ shippingSurchargeCents: surcharge }));
    assert.equal(result.offers.length, 0);
    assert.match(result.excluded[0].reason, /surcharge/);
  }
  assert.throws(() => offers(product({}), { ...config, settings: { ...config.settings, handlingFeeCents: 35 } }), /handling policy/);
});

test("tracked checkout eligibility is independent of Economy, and rejects unusable shipping", () => {
  const p = product({});
  for (const changes of [{ shippingEnabled: false }, { shippingClass: "oversized_pickup_only" as const }, { shippingClass: "digital" as const }, { packedWeightOz: null }, { allowGroundAdvantage: false }, { expeditedRequired: true }]) {
    assert.equal(offers({ ...p, ...changes }).offers.length, 0);
  }
  assert.equal(offers(p, { ...config, settings: { ...config.settings, economySeedMailEnabled: false } }).offers.length, 1);
  assert.equal(offers(p, { ...config, settings: { ...config.settings, groundAdvantageEnabled: false } }).offers.length, 0);
  // Live-only methods aren't marked checkout-supported until a live quote exists.
  assert.equal(offers(p, { ...config, settings: { ...config.settings, flatRateFallbackEnabled: false } }).offers.length, 0);
});

test("seed packages use checkout package tare/dimensions rather than raw product measurements", () => {
  const p = product({ shippingClass: "seed_package", packedWeightOz: 6, preferredPackageId: "preset_small_padded_mailer", packedLengthIn: 1, packedWidthIn: 1, packedHeightIn: 1, shippingSurchargeCents: 200 });
  const original = JSON.stringify({ p, config });
  const [offer] = offers(p).offers;
  assert.deepEqual([offer.shippingWeightOz, offer.shippingLengthIn, offer.shippingWidthIn, offer.shippingHeightIn], [6.6, 9, 6, 0.75]);
  const xml = buildGoogleMerchantFeed([p], site, config);
  assert.match(xml, /<g:shipping_label>bcn_usps_ground_fee_200<\/g:shipping_label>/);
  assert.match(xml, /<g:shipping_weight>6.6 oz<\/g:shipping_weight>/);
  assert.doesNotMatch(xml, /<g:shipping>|7\.49 USD/);
  assert.equal(JSON.stringify({ p, config }), original, "feed must not mutate checkout data");
});

test("invalid package dimensions are excluded rather than sent to Google", () => {
  const badPresets = config.packagePresets.map(p => ({ ...p, length_in: NaN }));
  const result = offers(product({}), { ...config, packagePresets: badPresets });
  assert.equal(result.offers.length, 0);
  assert.match(result.excluded[0].reason, /measurements|shipping/i);
});

test("shipping changes never alter offer identity, product price, stock, image or variant URL", () => {
  const p = product({ inventory: 7, variations: [variant(), variant({ id: "v100", packsConsumed: 4, price: 12.99 })] });
  const before = offers(p).offers;
  const after = offers({ ...p, shippingClass: "seed_package", preferredPackageId: "preset_small_padded_mailer", shippingSurchargeCents: 200 }).offers;
  const identity = (list: typeof before) => list.map(({ id, variantId, price, inventory, imageUrl, url }) => ({ id, variantId, price, inventory, imageUrl, url }));
  assert.deepEqual(identity(after), identity(before));
});

test("ambiguous IDs/prices fail safely without duplicate or invented parent offers", () => {
  const p = product({ variations: [variant()] });
  assert.throws(() => getGoogleMerchantOffers([p, p], site, config), /Duplicate/);
  assert.throws(() => offers({ ...p, variations: [variant(), variant()] }), /Duplicate/);
  assert.equal(offers({ ...p, variations: [variant({ id: undefined })] }).offers.length, 0);
  assert.equal(offers({ ...p, variations: [variant({ price: NaN })] }).offers.length, 0);
  assert.equal(offers(product({ id: "x".repeat(51) })).offers.length, 0);
  assert.throws(() => getGoogleMerchantOffers([p], "http://example.com", config), /Invalid/);
});

test('launch XML excludes unavailable variants without changing stable IDs or prices',()=>{
  const live=product({id:'live',variations:[variant()]});
  const unavailable=product({id:'unavailable',soldOut:true,inventory:99,variations:[variant({id:'out'})]});
  const xml=buildGoogleMerchantFeed([live,unavailable],site,config,{inStockOnly:true});
  assert.equal((xml.match(/<item>/g)??[]).length,1);
  assert.match(xml,new RegExp(getMerchantOfferId(live,live.variations![0])!));
  assert.match(xml,/<g:price>5\.99 USD<\/g:price>/);assert.doesNotMatch(xml,/out_of_stock/);
  assert.doesNotMatch(xml,/return_policy_label/);
  const labeled=buildGoogleMerchantFeed([live],site,config,{inStockOnly:true,returnPolicyLabel:'bcn_seed_packets_14_days'});
  assert.match(labeled,/<g:return_policy_label>bcn_seed_packets_14_days<\/g:return_policy_label>/);
  assert.throws(()=>buildGoogleMerchantFeed([live],site,config,{returnPolicyLabel:'<untrusted>'}),/Invalid return/);
});

test('seed offers use the official Google category and omit the appended store-wide promotion',()=>{
  const xml=buildGoogleMerchantFeed([product({description:'Plant these seeds in moist soil. 🎁 FREE MILKWEED SEEDS WITH EVERY ORDER! Free gift terms.',inventory:2})],site,config,{inStockOnly:true});
  assert.match(xml,/<g:google_product_category>543562<\/g:google_product_category>/);
  assert.match(xml,/Plant these seeds in moist soil/);assert.doesNotMatch(xml,/FREE MILKWEED|Free gift terms/);
});
test('approved launch holds surcharge and unreviewed offers without changing stock filtering',()=>{
 const make=(id:string, fee=0)=>product({id,shippingSurchargeCents:fee,variations:[variant({id:id+"_variant_1"})]});
 const config={settings:DEFAULT_SHIPPING_SETTINGS,packagePresets:DEFAULT_PACKAGE_PRESETS};
 const approved='prod_prairifire-crabapple-seeds';
 const xml=buildGoogleMerchantFeed([make(approved),make('unreviewed'),make('prod_staghorn-sumac-seeds',200)],'https://shop.basecampnorthpa.com',config,{inStockOnly:true,approvedLaunchOnly:true});
 assert.equal((xml.match(/<item>/g)||[]).length,1);
 assert.ok(xml.includes('<g:id>'+approved+'</g:id>'));
 assert.ok(!xml.includes('<g:shipping>'));
 assert.ok(!xml.includes('fee_200'));
 assert.equal((buildGoogleMerchantFeed([make(approved)],'https://shop.basecampnorthpa.com',config,{inStockOnly:true,approvedLaunchOnly:true}).match(/<item>/g)||[]).length,1);
});
