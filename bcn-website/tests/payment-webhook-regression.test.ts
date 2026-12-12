import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import Stripe from 'stripe';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const actual=createRequire(import.meta.url);
const requireLocal=(name:string)=>actual(name.startsWith('@/')?path.resolve(name.slice(2)):name);

test('signed test-mode payment webhook preserves order/item totals and rejects invalid signatures before writes',async()=>{
 const secret='whsec_synthetic_only';let order:any=null;let items:any[]=[];let writes=0;
 const session:any={id:'cs_test_synthetic',livemode:false,payment_status:'paid',amount_subtotal:599,amount_total:1148,total_details:{amount_shipping:549,amount_tax:0},currency:'usd',metadata:{fulfillment:'shipping',checkout_policy:'shipping_only_v1'}};
 const stripe=new Stripe('sk_test_synthetic',{apiVersion:'2025-02-24.acacia'});
 stripe.checkout.sessions.retrieve=(async()=>session) as any;
 stripe.checkout.sessions.listLineItems=(async()=>({data:[{quantity:1,amount_subtotal:599,description:'Synthetic seed packet',price:{product:{id:'prod_test_synthetic',name:'Synthetic seed packet',metadata:{}}}}]})) as any;
 const client={from(table:string){let inserted:any;const q:any={select:()=>q,eq:()=>q,in:()=>q,update:()=>q,insert(value:any){writes++;inserted=value;if(table==='order_items')items=value;return q;},maybeSingle:async()=>({data:table==='orders'?order:null,error:null}),single:async()=>{if(table==='orders'){order={id:'synthetic-order',...inserted};return{data:{id:order.id},error:null};}return{data:null,error:null};},then(resolve:any){resolve({data:[],error:null,count:items.length});}};return q;},rpc:async()=>({data:{status:'deducted'},error:null})};
 const sandboxModule = {exports:{}};const source=ts.transpileModule(readFileSync('app/api/stripe/webhook/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const req=(name:string)=>name==='stripe'?class{constructor(){return stripe;}}:name.endsWith('/supabase-service')?{getSupabaseServiceClient:()=>client}:requireLocal(name);
 vm.runInNewContext(source,{ module: sandboxModule,exports:sandboxModule.exports,require:req,process:{env:{STRIPE_SECRET_KEY:'sk_test_synthetic',STRIPE_WEBHOOK_SECRET:secret}},Request,Response,URL,Date,console:{error:()=>{}}});
 const event=JSON.stringify({type:'checkout.session.completed',data:{object:session}});
 const call=(signature:string)=>(sandboxModule.exports as any).POST(new Request('https://example.test/api/stripe/webhook',{method:'POST',headers:{'stripe-signature':signature},body:event}));
 assert.equal((await call('invalid')).status,400);assert.equal(writes,0);
 const signature=stripe.webhooks.generateTestHeaderString({payload:event,secret});const response=await call(signature);assert.equal(response.status,200);assert.equal((await response.json()).status,'created');
 assert.equal(order.total,11.48);assert.equal(order.subtotal,5.99);assert.equal(order.shipping_cost,5.49);assert.equal(items[0].product_name,'Synthetic seed packet');assert.equal(items[0].quantity,1);assert.equal(items[0].unit_price,5.99);assert.equal(items[0].line_total,5.99);
 const repeat=await call(signature);assert.equal((await repeat.json()).status,'duplicate');assert.equal(writes,2);
});

test('actual admin order detail renders saved Cilantro names, options and totals with null catalog links',()=>{
 const source=ts.transpileModule(readFileSync('components/admin-catalog-editor.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const sandboxModule = {exports:{}};vm.runInNewContext(source+'\nexports.TestOrderDetail=OrderDetail;',{ module: sandboxModule,exports:sandboxModule.exports,require:requireLocal,process:{env:{}},console,URL,Date});
 const order:any={id:'synthetic-history',created_at:'2026-11-25T12:00:00Z',currency:'usd',order_status:'new',payment_status:'paid',subtotal:2.5,shipping_cost:0,tax:0,total:2.5,fulfillment_type:'pickup',shipping_address:{},order_items:[{id:'first',product_id:null,variant_id:null,product_name:'Cilantro Starts',variant_name:'1 Pot (Multi-Plant)',quantity:1,unit_price:1.25,line_total:1.25},{id:'second',product_id:null,variant_id:null,product_name:'Cilantro Starts',variant_name:'1 Pot (Multi-Plant)',quantity:1,unit_price:1.25,line_total:1.25}]};
 const html=renderToStaticMarkup(React.createElement((sandboxModule.exports as any).TestOrderDetail,{order,onUpdateStatus:()=>{},onPurchaseLabel:()=>{},onVoidLabel:()=>{},onRefreshTracking:()=>{},onReturnInventory:()=>{},onPrintPackingSlip:()=>{},labelPurchasing:false,labelVoiding:false,trackingRefreshing:false,inventoryReturning:false}));
 assert.match(html,/Cilantro Starts/);assert.match(html,/1 Pot \(Multi-Plant\)/);assert.match(html,/\$1\.25/);assert.match(html,/\$2\.50/);
});
