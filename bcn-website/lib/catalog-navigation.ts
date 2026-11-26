export const shopCategories = ["Seeds", "Plants", "Cuttings"] as const;
export type ShopCategory = typeof shopCategories[number];
export type ShopSearchParams = {category?:string|string[];search?:string|string[];sort?:string|string[]};
const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]??"":value??"";

export function getCatalogSelection(params:ShopSearchParams={}) {
  const category=first(params.category)||"All";
  const search=first(params.search);
  const sort=first(params.sort)||"featured";
  const validCategory=category==="All"||shopCategories.includes(category as ShopCategory);
  return {category,search,sort,validCategory,
    canonicalPath:validCategory&&category!=="All"?`/?${new URLSearchParams({category})}`:"/",
    indexable:validCategory&&!search.trim()};
}
