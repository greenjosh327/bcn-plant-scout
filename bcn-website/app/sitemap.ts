import type {MetadataRoute} from "next";
import {headers} from "next/headers";
import {loadSitemapProducts} from "@/lib/sitemap-catalog";
import {buildSiteSitemap} from "@/lib/seo-sitemap";
import {BCN_SHOP_ORIGIN,getBcnSiteOrigin} from "@/lib/storefront";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const origin=getBcnSiteOrigin((await headers()).get("host"));
  const products=origin===BCN_SHOP_ORIGIN?await loadSitemapProducts():[];
  return buildSiteSitemap(origin,products);
}
