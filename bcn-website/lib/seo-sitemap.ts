import type {MetadataRoute} from "next";
import {articles} from "./articles";
import type {SitemapProduct} from "./sitemap-catalog";
import {buildCanonicalUrl,buildShopCatalogMetadata} from "./seo";
import {BCN_MAIN_ORIGIN,BCN_SHOP_ORIGIN,type BcnSiteOrigin} from "./storefront";
import {shopCategories} from "./catalog-navigation";
import {shopPolicyLinks} from "./shop-policies";

function date(value:string){const d=new Date(value);return Number.isNaN(d.getTime())?undefined:d;}
export function buildSiteSitemap(origin:BcnSiteOrigin,products:SitemapProduct[]=[]):MetadataRoute.Sitemap{
  if(origin===BCN_MAIN_ORIGIN)return [
    {url:buildCanonicalUrl("/"),changeFrequency:"weekly",priority:1},
    {url:buildCanonicalUrl("/articles"),changeFrequency:"weekly",priority:0.7},
    {url:buildCanonicalUrl("/about"),changeFrequency:"monthly",priority:0.6},
    ...articles.map(article=>({url:buildCanonicalUrl(`/articles/${article.slug}`),lastModified:date(article.updatedAt),changeFrequency:"monthly" as const,priority:0.7}))
  ];
  const active=products.filter(p=>p.active);
  const entries:MetadataRoute.Sitemap=[
    {url:`${BCN_SHOP_ORIGIN}/`,changeFrequency:"daily",priority:1},
    ...shopCategories.filter(category=>active.some(p=>p.category===category)).map(category=>({url:String(buildShopCatalogMetadata({category}).alternates!.canonical),changeFrequency:"daily" as const,priority:0.8})),
    ...shopPolicyLinks.map(link=>({url:buildCanonicalUrl(link.path),changeFrequency:"monthly" as const,priority:0.5})),
    ...active.filter(p=>p.slug).map(p=>({url:buildCanonicalUrl(`/shop/product/${p.slug}`),lastModified:date(p.updatedAt),changeFrequency:"daily" as const,priority:0.8}))
  ];
  return [...new Map(entries.map(entry=>[entry.url,entry])).values()];
}

export function buildSiteRobots(origin:BcnSiteOrigin):MetadataRoute.Robots{
  return {rules:[{userAgent:"*",allow:"/",disallow:["/admin","/shop/admin","/api","/cart","/auth","/account","/login","/preview","/drafts","/test","/dev"]}],host:origin,sitemap:`${origin}/sitemap.xml`};
}
