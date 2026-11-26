import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {getShippingExtras} from '../lib/shipping/rules';
import {DEFAULT_SHIPPING_SETTINGS} from '../lib/shipping/config';
import {createShippingQuoteFingerprint} from '../lib/shipping/fingerprint';

test('zero Native Berry surcharge scales correctly without removing other handling or product charges',()=>{
  const native={productId:'native',quantity:3,shippingClass:'seed_package',shippingEnabled:true,shippingSurchargeCents:0} as any;
  assert.equal(getShippingExtras([native],DEFAULT_SHIPPING_SETTINGS,6000),DEFAULT_SHIPPING_SETTINGS.handlingFeeCents);
  const other={...native,productId:'other',quantity:2,shippingSurchargeCents:100};
  assert.equal(getShippingExtras([native,other],{...DEFAULT_SHIPPING_SETTINGS,handlingFeeCents:50,freeShippingThresholdCents:null},6000),250);
});
test('a pre-change shipping quote cannot retain the old surcharge after configuration changes',()=>{
  const input={shippingItems:[{productId:'native',quantity:1,shippingSurchargeCents:200}],packagePlan:{packages:[],errors:[]},destinationAddress:{zip:'19103'}} as any;
  const before=createShippingQuoteFingerprint(input);input.shippingItems[0].shippingSurchargeCents=0;
  assert.notEqual(createShippingQuoteFingerprint(input),before);
  const route=readFileSync('app/api/checkout/route.ts','utf8');
  assert.match(route,/fingerprint !== quote.cart_fingerprint/);
});
test('the deployed Stripe shipping mapper passes through the selected quote cents without adding a Native Berry fee',()=>{
  const source=ts.createSourceFile('checkout.ts',readFileSync('app/api/checkout/route.ts','utf8'),ts.ScriptTarget.Latest,true);
  const fn=source.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='toStripeShippingOption');
  assert.ok(fn);
  // Execute only the existing pure mapper, not the checkout handler or Stripe SDK.
  const js=ts.transpileModule(fn.getText(source),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  const map=vm.runInNewContext(js+';toStripeShippingOption;',{});
  for(const amount of [549,629,667,895,1098,1790]){
    const result=map({amountCents:amount,currency:'usd',displayName:'USPS Ground Advantage',methodCode:'usps_ground_advantage',provider:'shippo',packageCount:2,rateMode:'live_rate_required'});
    assert.equal(result.shipping_rate_data.fixed_amount.amount,amount);
    assert.equal(result.shipping_rate_data.fixed_amount.currency,'usd');
  }
});
