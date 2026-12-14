import { fixtures,letter,flat,parcel,seed } from "./seed-fixtures";
import {profiles as runtimeProfiles} from "../lib/shipping/seed-v2";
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
  const profiles=fixtures;
  it("one and five packets fit A, eight mixed packets fit B",()=>{
    for(const quantity of [1,5,8]){
      const lines=quantity===8?[{...milk,quantity:4},{...other,quantity:4}]:[{...milk,quantity}];
      const plan=buildPackagePlan(lines,[],{...DEFAULT_SHIPPING_SETTINGS,seedProfiles:profiles});
      assert.equal(plan.packages.length,1);
      assert.equal(plan.packages[0].economyPackage?.packagePresetCode,quantity===8?"seed_v2_B":"seed_v2_A");
      assert.ok(plan.packages[0].economyPackage?.seedV2?.economy);
      assert.equal(plan.packages[0].economyPackage?.weightOz,quantity===8?1.8:quantity===5?1.05:0.45);
    }
  });
  it("keeps a thin letter separate from the Ground Advantage mailer",()=>{
    const plan=planSeeds([milk],[{...profiles[0],thickness:0.15},parcel]);
    assert.equal(plan.packages[0].packagePresetCode,"seed_v2_B");
    assert.equal(plan.packages[0].economyPackage?.packagePresetCode,"seed_v2_A");
    assert.equal(planSeeds([{...milk,scientificName:"Ginkgo biloba"}],profiles).packages[0].economyPackage,undefined);
  });
  it("withholds Economy and fails closed on missing physical evidence",()=>{
    for(const name of ["Ginkgo","Bottlebrush Buckeye","Aesculus parviflora","Ginkgo biloba"]){
      assert.equal(planSeeds([{...milk,name}],profiles).packages[0].economyPackage,undefined);
    }
    assert.equal(planSeeds([milk],profiles.map(p=>({...p,uniform:false}))).packages[0].economyPackage,undefined);
    for(const line of [{...milk,quantity:13},{...milk,productId:"unmeasured",packedWeightOz:null},{...milk,variantKey:"unknown"}]){
      assert.ok(planSeeds([line],profiles).errors.length);
    }
  });
  it("uses one measured box for two Persimmon 100 packs or bulky mixed lots, actual rate above capacity",()=>{
    const bulky=item({name:"American Persimmon 100",productId:"persimmon",variantKey:"bulky",shippingClass:"seed_package",packedWeightOz:2});
    for(const lines of [[{...bulky,quantity:2}],[milk,bulky]]){
      const box:Profile={...parcel,code:"C",flatCapacity:1,measuredOz:5,
        packets:lines.map(i=>({id:i.productId,count:i.quantity,variant:i.variantKey??"",depth:0.2,economy:false}))};
      const plan=planSeeds(lines,[...profiles,box]);
      assert.equal(plan.packages.length,1);
      assert.equal(plan.packages[0].weightOz,5);
      assert.equal(seedOptions(plan.packages[0],{amountCents:570,shippoRateIds:["r"]} as never)[0].amountCents,570);
    }
  });
  it("binds gross weight to the exact package, variant and counts without assuming unit weights",()=>{
    // Synthetic contents and existing depth fixture only. No production SKU mapping.
    const lines=[seed("test-only",10)];
    const slot={...parcel.packets[0],id:"test-only",count:10,weightOz:undefined};
    const measured:Profile={...parcel,measuredOz:3,packets:[slot]};
    const box:Profile={...measured,code:"C",length:10,width:6,thickness:2,tare:2};
    for(const p of [measured,box]){
      const plan=planSeeds(lines,[p]);
      assert.equal(plan.packages.length,1);
      assert.equal(plan.packages[0].weightOz,3);
      for(const line of [seed("test-only",9),seed("other",10),{...lines[0],variantKey:"other"}]){
        assert.equal(planSeeds([line],[p]).packages.length,0);
      }
      for(const invalid of [{...p,approved:false},{...p,thickness:0},{...p,packets:[{...slot,count:undefined}]},
        {...p,measuredOz:p.tare},{...p,limit:2},{...p,packets:[{...slot,weightOz:1}]}]){
        assert.equal(planSeeds(lines,[invalid]).packages.length,0);
      }
    }
  });
  it("never loads provisional or unapproved profiles from server configuration",t=>{
    const old=process.env.BCN_SEED_PROFILES;
    t.after(()=>{if(old===undefined)delete process.env.BCN_SEED_PROFILES;else process.env.BCN_SEED_PROFILES=old;});
    for(const raw of ["","bad",JSON.stringify([...fixtures,{...parcel,evidence:"verified",approved:false}])]){
      process.env.BCN_SEED_PROFILES=raw;
      assert.deepEqual(runtimeProfiles(),[]);
      assert.equal(buildPackagePlan([milk],[],{...DEFAULT_SHIPPING_SETTINGS,seedProfiles:runtimeProfiles()}).packages.length,0);
    }
  });
  it("rejects letter and flat as parcels, narrow label faces and thin tracked packages",()=>{
    for(const p of [letter,flat,{...parcel,thickness:0.25},{...parcel,code:"A" as const,width:3.625}]){
      assert.equal(planSeeds([seed("milk",4)],[p]).packages.length,0);
    }
  });
  it("checks mailpiece thickness, minimum capacity, combined weight and depth",()=>{
    const economy=(quantity:number,p:Profile)=>planSeeds([seed("persimmon",quantity)],[p,parcel]).packages[0].economyPackage;
    assert.equal(economy(2,letter)?.weightOz,1.3);
    assert.equal(economy(2,{...letter,thickness:0.251}),undefined);
    assert.equal(economy(4,letter),undefined);
    assert.equal(economy(3,flat),undefined);
    assert.equal(economy(4,flat)?.weightOz,2.6);
    assert.equal(economy(10,flat),undefined);
    assert.equal(economy(4,{...flat,thickness:0.751}),undefined);
    assert.equal(planSeeds([seed("milk",12)],fixtures).packages[0].economyPackage?.weightOz,2.4);
  });
  it("rejects a tracked quote without physical approval before calling Shippo",async()=>{
    await assert.rejects(buildShippingQuoteDraft({cart:cart([milk]),fulfillment:"shipping",destinationAddress,
      packagePresets:DEFAULT_PACKAGE_PRESETS,settings:{...DEFAULT_SHIPPING_SETTINGS,seedProfiles:[],flatRateFallbackEnabled:true}}),
      /No approved package/);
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
