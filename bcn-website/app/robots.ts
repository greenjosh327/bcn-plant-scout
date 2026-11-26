import type {MetadataRoute} from "next";
import {headers} from "next/headers";
import {buildSiteRobots} from "@/lib/seo-sitemap";
import {getBcnSiteOrigin} from "@/lib/storefront";
export const dynamic="force-dynamic";
export default async function robots():Promise<MetadataRoute.Robots>{
  return buildSiteRobots(getBcnSiteOrigin((await headers()).get("host")));
}