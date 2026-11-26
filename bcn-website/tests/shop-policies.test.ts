import assert from "node:assert/strict";
import test from "node:test";
import React, {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ShippingPage, {metadata as shippingMetadata} from "../app/shipping/page";
import ReturnsPage, {metadata as returnsMetadata} from "../app/returns/page";
import TermsPage, {metadata as termsMetadata} from "../app/terms/page";
import PrivacyPage, {metadata as privacyMetadata} from "../app/privacy-policy/page";
import ContactPage, {metadata as contactMetadata} from "../app/contact/page";
import {Footer} from "../components/footer";
import {shopPolicyLinks} from "../lib/shop-policies";

test("published policy routes are accessible and link working contact paths", t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,"React");
  Object.defineProperty(globalThis,"React",{configurable:true,value:React});
  t.after(()=>{if(before)Object.defineProperty(globalThis,"React",before);else Reflect.deleteProperty(globalThis,"React");});
  for(const Page of [ShippingPage,ReturnsPage,PrivacyPage,TermsPage]){
    const html=renderToStaticMarkup(createElement(Page));
    assert.equal((html.match(/<h1\b/g)??[]).length,1);
    assert.doesNotMatch(html,/draft|proposed|owner review|owner must|needs approval|not yet an approved/i);

    assert.match(html,/aria-label="Shop information"/);
    assert.doesNotMatch(html,/square\.site|squareup|refund within \d|guaranteed dispatch/i);
    for(const {path} of shopPolicyLinks)assert.ok(html.includes(`href="${path}"`));
  }
  const shipping=renderToStaticMarkup(createElement(ShippingPage));
  assert.doesNotMatch(shipping,/\$2 shipping surcharge per collection/);
  assert.match(shipping,/same checkout-calculated shipping rules/);
  assert.match(shipping,/orders@basecampnorthpa\.com/);
  const returns=renderToStaticMarkup(createElement(ReturnsPage));
  assert.match(returns,/within 14 days of delivery/);
  assert.match(returns,/not eligible for change-of-mind returns/);
  assert.match(returns,/consumer protections/);
  const privacy=renderToStaticMarkup(createElement(PrivacyPage));
  for(const provider of ["Stripe","Shippo","USPS","Supabase","Vercel","Google Analytics"])assert.ok(privacy.includes(provider));
  assert.match(privacy,/Retention varies by record type and provider/);
  const footer=renderToStaticMarkup(createElement(Footer));
  for(const {path} of shopPolicyLinks)assert.ok(footer.includes(`href="https://shop.basecampnorthpa.com${path}"`));
  assert.match(footer,/aria-label="Shop policies and contact"/);
  const contact=renderToStaticMarkup(createElement(ContactPage));
  assert.match(contact,/mailto:orders@basecampnorthpa\.com/);
  assert.match(contact,/BCN Shop orders are shipped/);
  assert.doesNotMatch(contact,/\bpickup\b/i);
});

test("approved policies and contact are indexable with Shop canonical and social URLs",()=>{
  for(const [metadata,path] of [[shippingMetadata,"/shipping"],[returnsMetadata,"/returns"],[privacyMetadata,"/privacy-policy"],[termsMetadata,"/terms"]] as const){
    assert.deepEqual(metadata.robots,{index:true,follow:true});
    assert.equal(metadata.alternates.canonical,`https://shop.basecampnorthpa.com${path}`);
    assert.equal(metadata.openGraph.url,metadata.alternates.canonical);
  }
  assert.deepEqual(contactMetadata.robots,{index:true,follow:true});
});
