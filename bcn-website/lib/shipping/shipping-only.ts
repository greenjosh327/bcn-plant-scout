import type {ShippingCartItem,ShippingQuoteOption} from './types';
import {isCompleteShippingAddress} from './address';
import type {ShippingAddress} from './types';

export const SHIPPING_ONLY_MESSAGE='BCN Shop offers shipping only. Enter a shipping address and choose a shipping method.';
export function validShippingAddress(address:ShippingAddress){
  return isCompleteShippingAddress(address)&&address.country==='US'&&/^[A-Z]{2}$/.test(address.state)&&/^\d{5}(?:-\d{4})?$/.test(address.zip);
}
export function canPurchaseShippingProduct(product:{ships?:boolean;shippingEnabled?:boolean;shippingClass?:string;shippingConfigurationComplete?:boolean}){
  return Boolean((product.shippingEnabled??product.ships)&&product.shippingClass&&product.shippingClass!=='oversized_pickup_only'&&product.shippingClass!=='digital'&&product.shippingConfigurationComplete!==false);
}
export function shippingOnlyCartError(items:ShippingCartItem[]){
  return !items.length||items.some(i=>!i.shippingEnabled||!i.shippingClass||i.shippingClass==='oversized_pickup_only'||i.shippingClass==='digital')?'One or more items are unavailable for online shipping. Remove them before checkout.':null;
}
export function isPhysicalShippingOption(option:ShippingQuoteOption,packageCount:number){
  return ['economy_seed_untracked','usps_ground_advantage','usps_priority','usps_priority_express'].includes(option.methodCode)
    &&option.checkoutSupported===true&&option.currency==='usd'&&Number.isSafeInteger(option.amountCents)&&option.amountCents>=0
    &&packageCount>0&&option.packageCount===packageCount;
}
// Preserve historical sessions and orders; new-policy sessions can never create
// a pickup order or pickup confirmation metadata.
export function orderFulfillmentFields(metadata?:Record<string,string>|null){
  if(metadata?.checkout_policy==='shipping_only_v1'&&metadata.fulfillment!=='shipping')throw new Error('Shipping-only session has invalid fulfillment metadata.');
  return metadata?.fulfillment==='shipping'?{fulfillment_type:'shipping' as const,pickup_location:null}:{fulfillment_type:'pickup' as const,pickup_location:'Base Camp North local pickup'};
}
