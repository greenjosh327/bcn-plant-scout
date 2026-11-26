import type {Product} from '../types';
import {getVariationKey} from '../cart';
import {getProductAvailableInventory} from '../inventory';
import {productToShippingCartItem} from '../shipping/cart-items';
import {buildPackagePlan} from '../shipping/package-builder';
import {evaluateShippingRules} from '../shipping/rules';
import type {ShippingPackagePreset,ShippingSettings} from '../shipping/types';
export const DIAGNOSTIC_OFFER_ID='prod_0b70691c-58ab-45d0-b392-87f19b0433bf';
// Temporary same-ID transition: no duplicate offer or shipping-price invention.
// Other legacy items are unchanged until Google carrier charges are verified.
export function prepareShippingDiagnostic(xml:string,products:Product[],config:{settings:ShippingSettings;packagePresets:ShippingPackagePreset[]}){
 const p=products.find(p=>p.id===DIAGNOSTIC_OFFER_ID);
 const v=p?.variations?.find(v=>/25/.test(v.name)&&v.price===p.price);
 if(!p?.active||!v?.id||getProductAvailableInventory(p,v)<=0)throw Error('DIAGNOSTIC_OFFER_UNAVAILABLE');
 const item=productToShippingCartItem(p,1,getVariationKey(v));const plan=buildPackagePlan([item],config.packagePresets,config.settings);
 const rules=evaluateShippingRules([item],plan,config.settings,Math.round(v.price*100));
 if(item.shippingSurchargeCents||plan.errors.length||plan.packages.length!==1||!rules.availableMethods.some(m=>m.methodCode==='usps_ground_advantage'&&m.checkoutSupported))throw Error('DIAGNOSTIC_GROUND_ELIGIBILITY_REQUIRED');
 const pkg=plan.packages[0];if([pkg.weightOz,pkg.lengthIn,pkg.widthIn,pkg.heightIn].some(n=>!Number.isFinite(n)||n<=0))throw Error('DIAGNOSTIC_PACKAGE_REQUIRED');
 let matches=0;
 const result=xml.replace(/<item>[\s\S]*?<\/item>/g,block=>{
  if(!block.includes(`<g:id>${DIAGNOSTIC_OFFER_ID}</g:id>`))return block;
  matches++;if(!block.includes(`<g:price>${v.price.toFixed(2)} USD</g:price>`))throw Error('DIAGNOSTIC_PRICE_MISMATCH');
  const without=block.replace(/\s*<g:shipping>[\s\S]*?<\/g:shipping>/g,'');
  return without.replace('</item>',`<g:shipping_label>bcn_usps_ground_fee_0</g:shipping_label>\n      <g:shipping_weight>${pkg.weightOz} oz</g:shipping_weight>\n      <g:shipping_length>${pkg.lengthIn} in</g:shipping_length>\n      <g:shipping_width>${pkg.widthIn} in</g:shipping_width>\n      <g:shipping_height>${pkg.heightIn} in</g:shipping_height>\n    </item>`);
 });
 if(matches!==1)throw Error('ONE_EXISTING_DIAGNOSTIC_OFFER_REQUIRED');
 return result;
}
