import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PACKAGE_PRESETS as presets,DEFAULT_SHIPPING_SETTINGS as settings} from '../lib/shipping/config';
import {buildPackagePlan} from '../lib/shipping/package-builder';
import {evaluateShippingRules} from '../lib/shipping/rules';
import type {ShippingCartItem} from '../lib/shipping/types';
const item=(patch:Partial<ShippingCartItem>={}):ShippingCartItem=>({productId:'seed',name:'Seed packet',quantity:1,shippingClass:'seed_envelope',shippingEnabled:true,localPickupEnabled:true,packedWeightOz:2,packedLengthIn:null,packedWidthIn:null,packedHeightIn:null,shipsAlone:false,expeditedRequired:false,allowGroundAdvantage:true,freeShippingEligible:false,shippingSurchargeCents:0,maxQuantityPerPackage:12,preferredPackageId:'preset_seed_envelope_4x6',...patch});
test('a stored 2 oz packet uses the existing padded mailer and includes its tare',()=>{
 const items=[item()],p=buildPackagePlan(items,presets,settings);assert.deepEqual(p.errors,[]);assert.equal(p.packages[0].packagePresetCode,'small_padded_mailer');assert.equal(p.packages[0].weightOz,2.6);assert.deepEqual([p.packages[0].lengthIn,p.packages[0].widthIn,p.packages[0].heightIn],[9,6,.75]);
 const r=evaluateShippingRules(items,p,settings);assert.ok(r.availableMethods.some(o=>o.methodCode==='usps_ground_advantage'));assert.ok(!r.availableMethods.some(o=>o.methodCode==='economy_seed_untracked'));
});
test('different seed packets combine with exact stored weights and one package tare',()=>{
 const p=buildPackagePlan([item({quantity:2,packedWeightOz:1.8}),item({productId:'other',packedWeightOz:3})],presets,settings);assert.deepEqual(p.errors,[]);assert.equal(p.packages.length,1);assert.equal(p.packages[0].weightOz,7.2);
});
test('the 16 oz mailer limit splits combined packets instead of suppressing their weight',()=>{
 const p=buildPackagePlan([item({quantity:6,packedWeightOz:3})],presets,settings);assert.deepEqual(p.errors,[]);assert.equal(p.packages.length,2);assert.deepEqual(p.packages.map(p=>p.weightOz),[15.6,3.6]);
 assert.ok(buildPackagePlan([item({packedWeightOz:16})],presets,settings).errors.length);
});
test('light Economy carts keep existing package weights and prices; padded mail never becomes letter postage',()=>{
 const items=[item({quantity:3,packedWeightOz:.05})],p=buildPackagePlan(items,presets,settings);assert.equal(p.packages[0].weightOz,1);assert.equal(p.packages[0].packagePresetCode,'seed_envelope_4x6');assert.equal(evaluateShippingRules(items,p,settings).availableMethods.find(o=>o.methodCode==='economy_seed_untracked')?.amountCents,settings.economySeedMailCents);
 const changed={...p,packages:p.packages.map(p=>({...p,packagePresetCode:'small_padded_mailer'}))};assert.ok(!evaluateShippingRules(items,changed,settings).availableMethods.some(o=>o.methodCode==='economy_seed_untracked'));
});
test('missing or invalid padded packaging fails closed and ships-alone remains separate',()=>{
 assert.ok(buildPackagePlan([item()],presets.filter(p=>p.code!=='small_padded_mailer'),settings).errors.length);
 assert.ok(buildPackagePlan([item()],presets.map(p=>p.code==='small_padded_mailer'?{...p,maximum_weight_oz:0}:p),settings).errors.length);
 const p=buildPackagePlan([item({shipsAlone:true,quantity:2})],presets,settings);assert.equal(p.packages.length,2);assert.ok(p.packages.every(p=>p.shipsAlone&&p.weightOz===2.6));
});
test('Ground Advantage excludes overweight, oversize and undersize parcels',()=>{
 const items=[item()],p=buildPackagePlan(items,presets,settings);
 for(const patch of [{weightOz:1121},{lengthIn:120,widthIn:10},{lengthIn:5,widthIn:2},{heightIn:.1}]){const bad={...p,packages:p.packages.map(p=>({...p,...patch}))};assert.ok(!evaluateShippingRules(items,bad,settings).availableMethods.some(o=>o.methodCode==='usps_ground_advantage'));}
});
