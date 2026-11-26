import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ProductPurchasePanel} from '../components/product-purchase-panel';
import type {Product} from '../lib/types';
const product={id:'prod_sumac',name:'Sumac Seeds',category:'Seeds',ships:true,shippingEnabled:true,shippingClass:'seed_envelope',price:12.99,inventory:12,variations:[{id:'100',name:'100 Seeds',sku:'100',price:12.99,inventory:99,packsConsumed:4},{id:'25',name:'25 Seeds',sku:'25',price:5.99,inventory:99,packsConsumed:1}]} as Product;
function render(variant?:string){
  const before=Object.getOwnPropertyDescriptor(globalThis,'React');Object.defineProperty(globalThis,'React',{configurable:true,value:React});
  try{return renderToStaticMarkup(React.createElement(ProductPurchasePanel,{product,initialVariantKey:variant}));}finally{if(before)Object.defineProperty(globalThis,'React',before);else Reflect.deleteProperty(globalThis,'React');}
}
test('a variant landing URL selects the requested pack and matching purchase price',()=>{
  const html=render('25');assert.match(html,/<option value="25" selected="">25 Seeds - \$5\.99/);assert.match(html,/\$5\.99/);assert.match(html,/Add to Cart/);
  assert.doesNotMatch(html,/<option value="100" selected/);
});
test('ordinary product URLs retain the existing default option',()=>{
  assert.match(render(),/<option value="100" selected="">100 Seeds - \$12\.99/);
});
