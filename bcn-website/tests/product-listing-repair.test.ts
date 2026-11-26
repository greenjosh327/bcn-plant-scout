import assert from 'node:assert/strict';
import test from 'node:test';
import React, {createElement} from 'react';
Object.assign(globalThis,{React});
import {renderToStaticMarkup} from 'react-dom/server';
import {products} from '../lib/products';
import {getProductAvailableInventory,validateCartInventory} from '../lib/inventory';
import {getProductImages,getPrimaryProductImage,getProductImageAltText} from '../lib/product-images';
import {buildProductOffers} from '../lib/structured-data';
import {ProductPurchasePanel} from '../components/product-purchase-panel';
import {ProductPhoto} from '../components/product-photo';
import {getCatalogProducts} from '../lib/catalog-db';
import type {Product,ProductVariation} from '../lib/types';

const variant=(patch:Partial<ProductVariation>={}):ProductVariation=>({id:'v',name:'25 Seeds',price:5.99,sku:'25',inventory:999,packsConsumed:1,active:true,soldOut:false,...patch});
const product=(patch:Partial<Product>={}):Product=>({...products[0],id:'p',slug:'seeds',name:'Test Seeds',category:'Seeds',active:true,inventory:20,price:5.99,soldOut:false,hasVariants:false,productType:'standard',variations:[],ships:true,shippingEnabled:true,shippingClass:'seed_envelope',shippingConfigurationComplete:true,...patch});

test('sold-out parents/variants and inactive variants cannot be displayed or purchased despite raw stock',()=>{
 for(const [p,v] of [[product({soldOut:true}),variant()],[product(),variant({soldOut:true})],[product(),variant({active:false})]] as const){
  assert.equal(getProductAvailableInventory(p,v),0);
  assert.equal(validateCartInventory([{product:p,variant:v,quantity:1}]).valid,false);
 }
});
test('shared seed stock uses explicit consumption; counts are not taken from stale variant cache',()=>{
 const p=product({inventory:7});assert.equal(getProductAvailableInventory(p,variant({name:'100 Seeds',packsConsumed:4})),1);
 assert.equal(validateCartInventory([{product:p,variant:variant(),quantity:4},{product:p,variant:variant({name:'100 Seeds',packsConsumed:4}),quantity:1}]).valid,false);
});
test('missing/empty bundle components fail closed rather than trusting cached availability',()=>{
 const p=product({productType:'bundle',bundleAvailability:{available:100,limitingComponents:[]},bundleComponents:[]});
 assert.equal(getProductAvailableInventory(p),0);assert.equal(validateCartInventory([{product:p,quantity:1}]).valid,false);
});
test('purchase panel reflects sold-out flags and shared seed stock in option labels and button',()=>{
 const p=product({soldOut:true,variations:[variant()]});const html=renderToStaticMarkup(createElement(ProductPurchasePanel,{product:p}));
 assert.match(html,/sold out/i);assert.doesNotMatch(html,/999 available|20 in stock/);assert.match(html,/disabled/);
 const markup=renderToStaticMarkup(createElement(ProductPurchasePanel,{product:product({inventory:7,variations:[variant({packsConsumed:4})]})}));
 assert.match(markup,/1 available/);assert.doesNotMatch(markup,/999 available/);
});
test('schema availability follows checkout stock and variant URLs select the actual advertised price',()=>{
 const v=variant({id:'pack-100',name:'100 Seeds',packsConsumed:4});const p=product({inventory:3,variations:[v]});
 const offer=buildProductOffers(p) as Record<string,unknown>;assert.equal(offer.availability,'https://schema.org/OutOfStock');assert.match(String(offer.url),/\?variant=pack-100$/);
 assert.equal((buildProductOffers(product({soldOut:true,variations:[variant()]})) as Record<string,unknown>).availability,'https://schema.org/OutOfStock');
 assert.equal(buildProductOffers(product({hasVariants:true})),undefined);
});
test('promotional and sample stock images are never represented as product photos',()=>{
 const p=product({images:['https://example.com/promotions/milkweed-giveaway.png'],imageDetails:undefined});
 const image=getPrimaryProductImage(p);assert.equal(image.isFallback,true);
 const html=renderToStaticMarkup(createElement(ProductPhoto,{image,productName:p.name}));assert.match(html,/Product photo coming soon/);assert.doesNotMatch(html,/<img|scout-seedling/);
 assert.equal(getProductImages(product({images:['/images/scout-seedling-tray.webp']}))[0].isFallback,true);
});
test('verified original photos and supplied alt text are preserved; missing alt uses product identity',()=>{
 const p=product({images:['https://example.com/seeds.jpg'],imageDetails:[{url:'https://example.com/seeds.jpg',altText:'Actual seeds in hand',isPrimary:true}]});
 assert.equal(getPrimaryProductImage(p).url,'https://example.com/seeds.jpg');assert.equal(getPrimaryProductImage(p).altText,'Actual seeds in hand');
 assert.match(getProductImageAltText(p,null),/Test Seeds/);assert.equal(getProductImageAltText(p,'Verified seed photo'),'Verified seed photo');
});
test('strict production catalog never falls back to sample merchandise on a database failure',async t=>{
 const keys=['NODE_ENV','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'];const before=keys.map(k=>process.env[k]);
 (process.env as Record<string,string|undefined>).NODE_ENV='production';process.env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co';process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-publishable-key';
 t.after(()=>keys.forEach((k,i)=>{if(before[i]===undefined)delete process.env[k];else process.env[k]=before[i]}));
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({message:'unavailable'}),{status:500}));
 await assert.rejects(getCatalogProducts(),/unavailable/i);
});
test('catalog excludes inactive and unfinished option labels but keeps parent identity',async t=>{
 const keys=['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'];const before=keys.map(k=>process.env[k]);
 process.env.NEXT_PUBLIC_SUPABASE_URL='https://catalog-test.supabase.co';process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='test-publishable-key';
 t.after(()=>keys.forEach((k,i)=>{if(before[i]===undefined)delete process.env[k];else process.env[k]=before[i]}));
 const rows:Record<string,unknown[]>={products:[{id:'p',name:'Seeds',slug:'seeds',category:'Seeds',price:5.99,inventory:20,active:true,sold_out:false}],product_images:[],bundle_components:[],product_variants:[{id:'v1',product_id:'p',active:false,name:'25 Seeds'},{id:'v2',product_id:'p',active:true,name:'New option',price:5,inventory:0}]};
 t.mock.method(globalThis,'fetch',async(input:RequestInfo|URL,init?:RequestInit)=>{const request=input instanceof Request?input:new Request(input,init);const url=new URL(request.url),table=url.pathname.split('/').at(-1)!;const data=rows[table];return new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json','Content-Range':`0-${data.length-1}/${data.length}`}})});
 const [p]=await getCatalogProducts({strict:true});assert.equal(p.hasVariants,true);assert.deepEqual(p.variations,[]);
});

test('legacy storage folder names do not invalidate a verified seed photo and long unpublished legacy IDs receive stable variant IDs',async()=>{
 const {getGoogleMerchantOffers,getMerchantOfferId}=await import('../lib/merchant-feed/feed');
 const {DEFAULT_PACKAGE_PRESETS,DEFAULT_SHIPPING_SETTINGS}=await import('../lib/shipping/config');
 const p=product({images:['https://example.com/products/old-bareroot-slug/seeds.jpg'],imageDetails:[{url:'https://example.com/products/old-bareroot-slug/seeds.jpg',altText:'Actual seeds in hand',isPrimary:true}]});
 const config={settings:DEFAULT_SHIPPING_SETTINGS,packagePresets:DEFAULT_PACKAGE_PRESETS};
 const result=getGoogleMerchantOffers([p],'https://shop.basecampnorthpa.com',config);
 assert.ok(!result.excluded.some(e=>e.reason==='Primary image requires review'));
 const id='prod_honey-locust-seeds-fast-growing-tree-deer-food-wildlife-permaculture';
 const v=variant({id:id+'_variant_1'});const offerId=getMerchantOfferId(product({id}),v)!;
 assert.ok(offerId.length<=50);assert.match(offerId,/^bcnv_/);assert.equal(offerId,getMerchantOfferId(product({id}),v));
});
