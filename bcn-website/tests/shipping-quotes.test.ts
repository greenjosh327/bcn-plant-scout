import {planSeeds, seedOptions, type Profile} from "../lib/shipping/seed-v2";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PACKAGE_PRESETS, DEFAULT_SHIPPING_SETTINGS } from "../lib/shipping/config";
import { buildPackagePlan } from "../lib/shipping/package-builder";
import { createShippingQuoteFingerprint } from "../lib/shipping/fingerprint";
import { buildShippingQuoteDraft, ShippingQuoteError } from "../lib/shipping/quote-builder";
import type { CheckoutCart } from "../lib/shipping/checkout-cart";
import type { ShippingCartItem, ShippingClass } from "../lib/shipping/types";

const destinationAddress = {
  name: "BCN Customer",
  street1: "123 Forest Rd",
  city: "Effort",
  state: "PA",
  zip: "18330",
  country: "US"
};

function withoutShippoToken<T>(callback: () => Promise<T>) {
  const previous = {
    SHIPPO_API_TOKEN: process.env.SHIPPO_API_TOKEN,
    SHIPPO_TOKEN: process.env.SHIPPO_TOKEN,
    SHIPPO_API_KEY: process.env.SHIPPO_API_KEY
  };
  delete process.env.SHIPPO_API_TOKEN;
  delete process.env.SHIPPO_TOKEN;
  delete process.env.SHIPPO_API_KEY;

  return callback().finally(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });
}

function item(overrides: Partial<ShippingCartItem> & { shippingClass?: ShippingClass | "" } = {}): ShippingCartItem {
  const shippingClass = overrides.shippingClass ?? "seed_envelope";
  return {
    productId: "prod_test",
    name: "Test Item",
    quantity: 1,
    shippingClass,
    shippingEnabled: shippingClass !== "digital" && shippingClass !== "oversized_pickup_only",
    localPickupEnabled: true,
    packedWeightOz: shippingClass === "seed_envelope" ? 0.05 : 8,
    packedLengthIn: null,
    packedWidthIn: null,
    packedHeightIn: null,
    shipsAlone: false,
    expeditedRequired: shippingClass === "tree",
    allowGroundAdvantage: shippingClass !== "tree",
    freeShippingEligible: false,
    shippingSurchargeCents: 0,
    maxQuantityPerPackage: shippingClass === "seed_envelope" ? 12 : 1,
    preferredPackageId: shippingClass === "tree" ? "preset_tree_box_36" : shippingClass === "seed_envelope" ? "preset_seed_envelope_4x6" : "preset_small_box",
    ...overrides
  };
}

function cart(shippingItems: ShippingCartItem[]): CheckoutCart {
  return {
    lines: shippingItems.map((shippingItem) => ({
      productId: shippingItem.productId,
      variantKey: shippingItem.variantKey,
      quantity: shippingItem.quantity
    })),
    items: [],
    shippingItems,
    subtotalCents: 2500
  };
}

describe("BCN shipping quotes", () => {
  it("creates the same cart fingerprint regardless of cart line order", () => {
    const first = item({ productId: "prod_a", name: "A" });
    const second = item({ productId: "prod_b", name: "B", shippingClass: "seed_package" });
    const planA = buildPackagePlan([first, second], DEFAULT_PACKAGE_PRESETS, DEFAULT_SHIPPING_SETTINGS);
    const planB = buildPackagePlan([second, first], DEFAULT_PACKAGE_PRESETS, DEFAULT_SHIPPING_SETTINGS);

    assert.equal(
      createShippingQuoteFingerprint({ shippingItems: [first, second], packagePlan: planA, destinationAddress }),
      createShippingQuoteFingerprint({ shippingItems: [second, first], packagePlan: planB, destinationAddress })
    );
  });

  it("returns saved-quote options from configured fallback rates when Shippo is unavailable", async () => {
    await withoutShippoToken(async () => {
      const draft = await buildShippingQuoteDraft({
        cart: cart([item({ quantity: 2 })]),
        fulfillment: "shipping",
        destinationAddress,
        packagePresets: DEFAULT_PACKAGE_PRESETS,
        settings: DEFAULT_SHIPPING_SETTINGS,
        now: new Date("2026-07-13T12:00:00Z")
      });

      assert.equal(draft.addressValidationStatus, "validation_unavailable");
      assert.ok(draft.availableOptions.some((option) => option.methodCode === "economy_seed_untracked" && option.requiresUntrackedAcknowledgement));
      assert.ok(draft.availableOptions.some((option) => option.methodCode === "usps_ground_advantage" && option.provider === "flat_rate"));
    });
  });

  it("does not invent tree shipping when live rates are unavailable", async () => {
    await withoutShippoToken(async () => {
      await assert.rejects(
        buildShippingQuoteDraft({
          cart: cart([item({ shippingClass: "tree", packedWeightOz: 24, allowGroundAdvantage: false })]),
          fulfillment: "shipping",
          destinationAddress,
          packagePresets: DEFAULT_PACKAGE_PRESETS,
          settings: DEFAULT_SHIPPING_SETTINGS
        }),
        (error) => error instanceof ShippingQuoteError && /Tree shipping is temporarily unavailable/.test(error.message)
      );
    });
  });
});
describe("measured seed shipping",()=>{
  const milk = item({name:"Common Milkweed 25",productId:"milk"});
  const other = item({name:"Aster",productId:"aster"});
  const profiles:Profile[] = (["A","B"] as const).map(code=>({
    code,approved:true,capacity:code==="A"?5:12,flatCapacity:code==="A"?5:12,
    length:code==="A"?7:9,width:code==="A"?4:7,thickness:code==="A"?0.25:0.5,
    tare:0.3,limit:8,flexible:true,uniform:true,mailClass:code==="A"?"letter":"flat",
    packets:["milk","aster"].map(id=>({id,variant:"",depth:0.04,economy:true}))
  }));
  it("one and five packets fit A, eight mixed packets fit B",()=>{
    for(const quantity of [1,5,8]){
      const lines=quantity===8?[{...milk,quantity:4},{...other,quantity:4}]:[{...milk,quantity}];
      const plan=buildPackagePlan(lines,[],{...DEFAULT_SHIPPING_SETTINGS,seedProfiles:profiles});
      assert.equal(plan.packages.length,1);
      assert.equal(plan.packages[0].packagePresetCode,quantity===8?"seed_v2_B":"seed_v2_A");
      assert.ok(plan.packages[0].seedV2?.economy);
      assert.equal(plan.packages[0].weightOz,0.3+quantity*0.05);
    }
  });
  it("keeps a thin letter separate from the Ground Advantage mailer",()=>{
    const plan=planSeeds([milk],[{...profiles[0],thickness:0.15},profiles[1]]);
    assert.equal(plan.packages[0].packagePresetCode,"seed_v2_B");
    assert.equal(plan.packages[0].economyPackage?.packagePresetCode,"seed_v2_A");
    assert.equal(planSeeds([{...milk,scientificName:"Ginkgo biloba"}],profiles).packages[0].seedV2?.economy,false);
  });
  it("withholds Economy and fails closed on missing physical evidence",()=>{
    for(const name of ["Ginkgo","Bottlebrush Buckeye","Aesculus parviflora","Ginkgo biloba"]){
      assert.equal(planSeeds([{...milk,name}],profiles).packages[0].seedV2?.economy,false);
    }
    assert.equal(planSeeds([milk],profiles.map(p=>({...p,uniform:false}))).packages[0].seedV2?.economy,false);
    for(const line of [{...milk,quantity:13},{...milk,packedWeightOz:null},{...milk,variantKey:"unknown"}]){
      assert.ok(planSeeds([line],profiles).errors.length);
    }
  });
  it("uses one measured box for two Persimmon 100 packs or bulky mixed lots, actual rate above capacity",()=>{
    const bulky=item({name:"American Persimmon 100",productId:"persimmon",shippingClass:"seed_package",packedWeightOz:2});
    for(const lines of [[{...bulky,quantity:2}],[milk,bulky]]){
      const box:Profile={...profiles[1],code:"C",flatCapacity:1,measuredOz:5,
        packets:lines.map(i=>({id:i.productId,count:i.quantity,variant:"",depth:0.2,economy:false}))};
      const plan=planSeeds(lines,[...profiles,box]);
      assert.equal(plan.packages.length,1);
      assert.equal(plan.packages[0].weightOz,5);
      assert.equal(seedOptions(plan.packages[0],{amountCents:570,shippoRateIds:["r"]} as never)[0].amountCents,570);
    }
  });
  it("defaults to tracked, charges once and respects 800 cents",()=>{
    const pkg=planSeeds([milk],profiles).packages[0];
    for(const amountCents of [570,800,801]){
      const options=seedOptions(pkg,{amountCents,shippoRateIds:["r"]} as never,{} as never);
      assert.deepEqual(options.map(o=>o.amountCents),[amountCents>800?801:699,299]);
    }
    assert.deepEqual(seedOptions(pkg),[]);
  });
});
