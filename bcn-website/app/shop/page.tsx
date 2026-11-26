import type {Metadata} from "next";
import {ShopCatalog} from "@/components/shop-catalog";
import type {ShopSearchParams} from "@/lib/catalog-navigation";
import {getShopPageMetadata} from "@/lib/shop-page-data";

export const dynamic="force-dynamic";
type ShopPageProps={searchParams:Promise<ShopSearchParams>};
// Public /shop URLs redirect to the Shop root in next.config.ts. Keep the same
// catalog renderer for local/preview routing, without duplicating storefront logic.
export async function generateMetadata({searchParams}:ShopPageProps):Promise<Metadata>{
  return getShopPageMetadata(await searchParams);
}
export default function ShopPage({searchParams}:ShopPageProps){return <ShopCatalog searchParams={searchParams}/>;}