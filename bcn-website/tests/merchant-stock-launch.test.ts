import test from 'node:test';
import assert from 'node:assert/strict';
import {products} from '../lib/products';
import {getProductAvailableInventory,validateCartInventory} from '../lib/inventory';
import {APPROVED_OFFER_IDS} from '../lib/merchant-feed/approved-scope';
import type {Product,ProductVariation} from '../lib/types';

for(const name of ['Black Huckleberry','Fragrant Sumac','Maypop'])test(`${name}: 50 packet units are shared across 25/100-seed offers`,()=>{
 const p:Product={...products[0],id:name,name,category:'Seeds',productType:'standard',inventory:50,soldOut:false};
 const small:ProductVariation={id:'25',name:'Pack of 25',sku:'25',price:5.99,inventory:50,active:true,soldOut:false,packsConsumed:1};
 const large:ProductVariation={...small,id:'100',name:'Pack of 100',inventory:12,packsConsumed:4};
 assert.equal(getProductAvailableInventory(p,small),50);assert.equal(getProductAvailableInventory(p,large),12);
 assert.equal(validateCartInventory([{product:p,variant:large,quantity:12},{product:p,variant:small,quantity:2}]).valid,true);
 assert.equal(validateCartInventory([{product:p,variant:large,quantity:12},{product:p,variant:small,quantity:3}]).valid,false);
 assert.equal(validateCartInventory([{product:p,variant:large,quantity:13}]).valid,false);
});
test('approved seed launch retains all twelve existing offer identities and excludes live plants',()=>{
 const prior=['prod_0b70691c-58ab-45d0-b392-87f19b0433bf','bcnv_3a85776f62d98cc1700087c39d0dad0d34b409f9','prod_carolina-snailseed-seeds','bcnv_71293d25cc35a9ba347fcdb9bdcfada58aab96f4','prod_common-milkweed-seeds','prod_native-berry-food-forest-seed-collection','prod_pennsylvania-native-seed-collection','prod_prairifire-crabapple-seeds','prod_staghorn-sumac-seeds','bcnv_ea8339432eb414882768a517071201fa19e02484','prod_swamp-chestnut-oak-acorns','prod_wildlife-habitat-seed-collection'];
 assert.equal(APPROVED_OFFER_IDS.size,27);for(const id of prior)assert.ok(APPROVED_OFFER_IDS.has(id));
 for(const id of ['prod_421e91b1-62b3-45cd-bf14-9b33caf373b8','prod_american-hybrid-chestnut-bareroot','prod_catalpa-tree-18-starter-tree-trade-pot-12','prod_canada-moonseed-seeds','prod_smooth-sumac-seeds'])assert.ok(!APPROVED_OFFER_IDS.has(id));
});
