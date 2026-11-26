import {createClient} from "@supabase/supabase-js";
import type {Product} from "./types";

export type SitemapProduct=Pick<Product,"slug"|"active"|"category"|"updatedAt">;
type Row={id:string;slug:string;active:boolean;category:Product["category"];updated_at:string};
type ReadPage=(offset:number)=>PromiseLike<{data:Row[]|null;error:unknown;count:number|null}>;

function publicCatalogReader():ReadPage {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw new Error("Sitemap catalog configuration unavailable.");
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  return offset=>client.from("products").select("id,slug,active,category,updated_at",{count:"exact"})
    .eq("active",true).order("id").range(offset,offset+999);
}

// SEO-only read: do not import pending feed/catalog/inventory changes or fallback data.
export async function loadSitemapProducts(readPage:ReadPage=publicCatalogReader()):Promise<SitemapProduct[]> {
  const rows:Row[]=[],seen=new Set<string>();
  let total:number|undefined;
  while(rows.length<50000){
    const {data,error,count}=await readPage(rows.length);
    if(error||!data||count===null||!Number.isInteger(count)||count<0)throw new Error("Sitemap catalog read failed.");
    if(total!==undefined&&total!==count)throw new Error("Sitemap catalog changed during pagination.");
    total=count;
    for(const row of data){
      if(!row.id||!row.slug||row.active!==true||seen.has(row.id))throw new Error("Invalid sitemap catalog row.");
      seen.add(row.id);rows.push(row);
    }
    if(rows.length===total)return rows.map(row=>({slug:row.slug,active:row.active,category:row.category,updatedAt:row.updated_at}));
    if(!data.length||rows.length>total)throw new Error("Incomplete sitemap catalog.");
  }
  throw new Error("Sitemap catalog exceeds safe limit.");
}
