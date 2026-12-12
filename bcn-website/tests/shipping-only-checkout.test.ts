import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {POST as checkout} from '../app/api/checkout/route';
import {POST as quoteEndpoint} from '../app/api/shipping/quote/route';
import {buildProductOffers} from '../lib/structured-data';
import {ProductPurchasePanel} from '../components/product-purchase-panel';
import {buildShippingQuoteDraft} from '../lib/shipping/quote-builder';
import {buildPackagePlan} from '../lib/shipping/package-builder';
import {createShippingQuoteFingerprint} from '../lib/shipping/fingerprint';
import {DEFAULT_SHIPPING_SETTINGS as settings,DEFAULT_PACKAGE_PRESETS as packagePresets} from '../lib/shipping/config';
import {isPhysicalShippingOption,canPurchaseShippingProduct,orderFulfillmentFields,shippingOnlyCartError} from '../lib/shipping/shipping-only';
const address={name:'Synthetic test',street1:'Test street',city:'Test',state:'PA',zip:'19103',country:'US'};
const item={productId:'test',name:'Seed packet',quantity:1,shippingClass:'seed_envelope',shippingEnabled:true,localPickupEnabled:true,packedWeightOz:.05,preferredPackageId:'preset_seed_envelope_4x6',maxQuantityPerPackage:12,allowGroundAdvantage:true,expeditedRequired:false,shippingSurchargeCents:0} as any;
const cart={shippingItems:[item],items:[],lines:[{productId:'test',quantity:1}],subtotalCents:599} as any;
const request=(body:any)=>new Request('https://shop.basecampnorthpa.com/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('public checkout and quote endpoints reject missing, pickup and unknown fulfillment before any external calls',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('MUST_NOT_CALL');});
 for(const fulfillment of [undefined,'pickup','local_pickup','digital_delivery','other'])for(const post of [checkout,quoteEndpoint]){
  const r=await post(request({fulfillment,lines:[{productId:'test',quantity:1}]}));assert.equal(r.status,400);assert.match((await r.json()).error,/shipping only/i);
 }
});
test('quote engine cannot generate pickup or addressless shipping quotes',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('MUST_NOT_CALL');});
 await assert.rejects(buildShippingQuoteDraft({cart,fulfillment:'pickup',settings,packagePresets}),/shipping only/i);
 await assert.rejects(buildShippingQuoteDraft({cart,fulfillment:'shipping',settings,packagePresets}),/shipping address/i);
 await assert.rejects(buildShippingQuoteDraft({cart,fulfillment:'shipping',settings,packagePresets,destinationAddress:{...address,country:'CA'}}),/shipping address/i);
 assert.match(shippingOnlyCartError([{...item,shippingEnabled:false}])!,/unavailable/);
 assert.match(shippingOnlyCartError([{...item,shippingClass:'oversized_pickup_only'}])!,/unavailable/);
});
function harness(change:any={}){
 let writes=0,sessions=0,payload:any;
 const p=buildPackagePlan([item],packagePresets,settings);
 const option={id:'usps_ground_advantage',methodCode:'usps_ground_advantage',displayName:'USPS Ground Advantage',amountCents:549,currency:'usd',provider:'shippo',trackingIncluded:true,packageCount:1,checkoutSupported:true,rateMode:'live_rate_required',...change.option};
 const row={id:'synthetic-quote',quote_status:'open',expires_at:new Date(Date.now()+60000).toISOString(),destination_address:address,address_validation_status:'valid',available_options:[option],cart_fingerprint:createShippingQuoteFingerprint({shippingItems:[item],packagePlan:p,destinationAddress:address}),...change.row};
 const query:any={select:()=>query,eq:()=>query,is:()=>query,maybeSingle:async()=>({data:row,error:null}),update:()=>{writes++;return query;},single:async()=>({data:{...row,selected_option:option},error:null})};
 const actual=createRequire(import.meta.url);const sandboxModule = {exports:{}};
 const source=ts.transpileModule(readFileSync('app/api/checkout/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const req=(name:string)=>{
  if(name==='stripe')return class{checkout={sessions:{create:async(params:any)=>{sessions++;payload=params;return{id:'synthetic-session',url:'https://example.test/checkout'};}}};};
  if(name.endsWith('/supabase-service'))return{getSupabaseServiceClient:()=>({from:()=>query})};
  if(name.endsWith('/shipping/server'))return{getShippingRuntimeConfig:async()=>({settings,packagePresets})};
  if(name.endsWith('/shipping/checkout-cart'))return{...actual(path.resolve('lib/shipping/checkout-cart.ts')),buildCheckoutCart:async()=>cart};
  return actual(name.startsWith('@/')?path.resolve(name.slice(2)+'.ts'):name);
 };
 vm.runInNewContext(source,{ module: sandboxModule,exports:sandboxModule.exports,require:req,process:{env:{STRIPE_SECRET_KEY:'synthetic_test_only'}},Request,Response,URL,Date,console:{error:()=>{}}});
 return{post:(sandboxModule.exports as any).POST,option,get state(){return{writes,sessions,payload};}};
}
test('real checkout handler requires shipping quote, complete address and a current supported option',async()=>{
 const h=harness();const r=await h.post(request({fulfillment:'shipping',shippingQuoteId:'synthetic-quote',selectedShippingOptionId:'usps_ground_advantage',destinationAddress:address}));
 assert.equal(r.status,200);assert.equal(h.state.sessions,1);assert.equal(h.state.payload.metadata.fulfillment,'shipping');assert.equal(h.state.payload.metadata.checkout_policy,'shipping_only_v1');assert.deepEqual(Array.from(h.state.payload.shipping_address_collection.allowed_countries),['US']);assert.equal(h.state.payload.shipping_options[0].shipping_rate_data.fixed_amount.amount,549);
 const missing=harness();assert.equal((await missing.post(request({fulfillment:'shipping',destinationAddress:address}))).status,400);assert.equal(missing.state.sessions,0);assert.equal(missing.state.writes,0);
});
test('saved zero-cost pickup/digital options and old addressless pickup quotes cannot bypass shipping',async()=>{
 for(const change of [{option:{id:'local_pickup',methodCode:'local_pickup',amountCents:0}},{option:{id:'digital_delivery',methodCode:'digital_delivery',amountCents:0}},{row:{address_validation_status:'not_required'}},{row:{expires_at:'invalid'}}]){
  const h=harness(change);const r=await h.post(request({fulfillment:'shipping',shippingQuoteId:'synthetic-quote',selectedShippingOptionId:h.option.id,destinationAddress:address}));assert.equal(r.status,400);assert.equal(h.state.sessions,0);assert.equal(h.state.writes,0);
 }
 const h=harness();assert.equal((await h.post(request({fulfillment:'shipping',shippingQuoteId:'synthetic-quote',selectedShippingOptionId:h.option.id,destinationAddress:{...address,zip:''}}))).status,400);assert.equal(h.state.sessions,0);
});
test('future order metadata is shipping-only while historical pickup records retain their fulfillment',()=>{
 assert.deepEqual(orderFulfillmentFields({fulfillment:'shipping',checkout_policy:'shipping_only_v1'}),{fulfillment_type:'shipping',pickup_location:null});
 assert.throws(()=>orderFulfillmentFields({fulfillment:'pickup',checkout_policy:'shipping_only_v1'}),/invalid fulfillment/);
 assert.equal(orderFulfillmentFields({fulfillment:'pickup'}).fulfillment_type,'pickup');
 assert.equal(isPhysicalShippingOption({methodCode:'local_pickup'} as any,1),false);
});
test('unshippable products remain visible but their purchase controls are disabled',()=>{
 const product={id:'test',name:'Visible nursery item',price:10,inventory:3,category:'Plants',shippingClass:'oversized_pickup_only',shippingEnabled:false,ships:false} as any;
 assert.equal(canPurchaseShippingProduct(product),false);
 assert.equal(buildProductOffers(product),undefined);assert.equal(product.inventory,3);
 const before=Object.getOwnPropertyDescriptor(globalThis,'React');Object.defineProperty(globalThis,'React',{configurable:true,value:React});
 try{const html=renderToStaticMarkup(React.createElement(ProductPurchasePanel,{product}));assert.match(html,/Unavailable for online shipping/);assert.match(html,/<button[^>]*disabled/);}finally{if(before)Object.defineProperty(globalThis,'React',before);else Reflect.deleteProperty(globalThis,'React');}
});
