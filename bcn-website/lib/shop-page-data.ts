import {cache} from "react";
import {getCatalogProducts} from "./catalog-db";
import {getCatalogSelection,type ShopSearchParams} from "./catalog-navigation";
import {buildShopCatalogMetadata} from "./seo";

// The page and its metadata share the existing catalog loader in one render.
// Keep existing storefront loading/fallback behavior; no stock/price writes.
const loadProducts=cache(()=>getCatalogProducts());
export async function loadShopPageData(params:ShopSearchParams={}){
  const selection=getCatalogSelection(params),search=selection.search.toLowerCase();
  const products=(await loadProducts()).filter(p=>p.active)
    .filter(p=>selection.category==="All"||p.category===selection.category)
    .filter(p=>!search||[p.name,p.scientificName,p.commonName,p.description,...p.tags].join(" ").toLowerCase().includes(search))
    .sort((a,b)=>selection.sort==="price-low"?a.price-b.price:selection.sort==="price-high"?b.price-a.price:selection.sort==="name"?a.name.localeCompare(b.name):Number(b.featured)-Number(a.featured));
  return {selection,products};
}
export async function getShopPageMetadata(params:ShopSearchParams={}){
  const {products}=await loadShopPageData(params);
  return buildShopCatalogMetadata(params,products.length>0);
}
