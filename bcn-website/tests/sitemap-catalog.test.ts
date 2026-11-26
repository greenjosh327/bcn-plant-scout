import assert from "node:assert/strict";
import test from "node:test";
import {loadSitemapProducts} from "../lib/sitemap-catalog";

const row={id:"one",slug:"seed-packet",active:true,category:"Seeds" as const,updated_at:"2026-11-14"};
test("sitemap read paginates public active identifiers without photos, prices or fallback products",async()=>{
  const offsets:number[]=[];
  const products=await loadSitemapProducts(async offset=>{offsets.push(offset);return {data:offset===0?[row]:[{...row,id:"two",slug:"second"}],count:2,error:null};});
  assert.deepEqual(offsets,[0,1]);assert.equal(products.length,2);
  assert.deepEqual(Object.keys(products[0]).sort(),["active","category","slug","updatedAt"]);
});
test("sitemap database failure, missing rows, changing totals and duplicates fail closed",async()=>{
  await assert.rejects(loadSitemapProducts(async()=>({data:null,error:{message:"private error"},count:null})),/catalog read failed/);
  await assert.rejects(loadSitemapProducts(async()=>({data:[],error:null,count:1})),/Incomplete/);
  await assert.rejects(loadSitemapProducts(async offset=>({data:[{...row,id:String(offset)}],error:null,count:offset?3:2})),/changed/);
  await assert.rejects(loadSitemapProducts(async()=>({data:[row],error:null,count:2})),/Invalid/);
});
