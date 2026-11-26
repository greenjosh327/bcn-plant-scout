import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
import nextConfig from "../next.config";
import {BCN_MAIN_ORIGIN,BCN_SHOP_ORIGIN,getBcnSiteOrigin} from "../lib/storefront";
import {getCatalogSelection} from "../lib/catalog-navigation";
import {buildCanonicalUrl,buildPageMetadata,buildProductMetadata,buildRootMetadata,buildShopCatalogMetadata} from "../lib/seo";
import {buildSiteRobots,buildSiteSitemap} from "../lib/seo-sitemap";
import {buildHomepageStructuredData,buildShopHomepageStructuredData,buildProductBreadcrumbList} from "../lib/structured-data";
import type {Product} from "../lib/types";

const product=(overrides:Partial<Product>={}):Product=>({id:"p",slug:"example-seeds",name:"Example seeds",category:"Seeds",active:true,description:"A packet of tree seeds",price:5.99,inventory:2,images:[],updatedAt:"2026-11-14T00:00:00Z",...overrides} as Product);

test("request-host selection uses only the exact public Shop hostname and defaults safely for other inputs",()=>{
  for(const host of ["shop.basecampnorthpa.com","SHOP.BASECAMPNORTHPA.COM","shop.basecampnorthpa.com:443"])assert.equal(getBcnSiteOrigin(host),BCN_SHOP_ORIGIN);
  for(const host of [null,"basecampnorthpa.com","www.basecampnorthpa.com","localhost:3106","evil.example","shop.basecampnorthpa.com.evil.example","shop.basecampnorthpa.com/path","user@shop.basecampnorthpa.com","shop.basecampnorthpa.com,evil.example"])assert.equal(getBcnSiteOrigin(host),BCN_MAIN_ORIGIN);
});

test("main homepage and Shop root have distinct canonical origins without altering verification or root brand metadata",()=>{
  const main=buildPageMetadata({title:"Base Camp North",description:"Nursery",path:"/"});
  const shop=buildShopCatalogMetadata();
  assert.equal(main.alternates!.canonical,`${BCN_MAIN_ORIGIN}/`);
  assert.equal(shop.alternates!.canonical,`${BCN_SHOP_ORIGIN}/`);
  assert.equal(shop.metadataBase?.origin,BCN_SHOP_ORIGIN);
  assert.equal(main.metadataBase!.origin,BCN_MAIN_ORIGIN);
  assert.deepEqual(shop.robots,{index:true,follow:true});
  assert.equal(buildRootMetadata().verification?.google,"NJW4KYwF6Rx2nWt9Ji1q9VYbJvIvzlbgaLABSjkdjqg");
  assert.equal(buildRootMetadata().metadataBase?.origin,BCN_MAIN_ORIGIN);
});

test("curated categories retain self-canonicals while sort/tracking/search do not create duplicate indexable pages",()=>{
  for(const category of ["Seeds","Plants","Cuttings"]){
    const m=buildShopCatalogMetadata({category,sort:"price-low"});
    assert.equal(m.alternates!.canonical,`${BCN_SHOP_ORIGIN}/?category=${category}`);
    assert.equal(m.openGraph?.url,m.alternates!.canonical);
    const {resolveAbsoluteUrlWithPathname}=createRequire(`${process.cwd()}/package.json`)("next/dist/lib/metadata/resolvers/resolve-url");
    assert.equal(resolveAbsoluteUrlWithPathname(m.alternates!.canonical,m.metadataBase,"/",{trailingSlash:false}),m.alternates!.canonical);
    assert.deepEqual(m.robots,{index:true,follow:true});
  }
  assert.deepEqual(buildShopCatalogMetadata({category:"Seeds",search:"oak"}).robots,{index:false,follow:true});
  assert.deepEqual(buildShopCatalogMetadata({category:"Unknown"}).robots,{index:false,follow:true});
  assert.deepEqual(buildShopCatalogMetadata({category:"Seeds"},false).robots,{index:false,follow:true});
  assert.equal(getCatalogSelection({category:["Seeds","Plants"],search:["oak","pine"]}).search,"oak");
  assert.equal(getCatalogSelection({category:"All",sort:"featured"}).canonicalPath,"/");
});

test("product canonical URLs preserve existing product slugs and consolidate query variants to the product base",()=>{
  const p=product(),m=buildProductMetadata(p);
  assert.equal(m.alternates!.canonical,`${BCN_SHOP_ORIGIN}/shop/product/example-seeds`);
  assert.equal(m.metadataBase!.origin,BCN_SHOP_ORIGIN);
  assert.equal(buildCanonicalUrl("/shop/product/example-seeds/?variant=v25&utm_source=test"),m.alternates!.canonical);
  assert.equal(buildCanonicalUrl("/shop?category=Seeds"),`${BCN_SHOP_ORIGIN}/`);
  assert.equal(buildCanonicalUrl("/articles/field-notes/"),`${BCN_MAIN_ORIGIN}/articles/field-notes`);
  assert.equal(buildCanonicalUrl("https://evil.example/shop/product/example-seeds"),m.alternates!.canonical);
});

test("main and Shop sitemaps contain only their own canonical hosts and exclude filtered duplicates/inactive products",()=>{
  const products=[product(),product({id:"p2",slug:"cuttings",category:"Cuttings"}),product({id:"inactive",slug:"private",active:false})];
  const main=buildSiteSitemap(BCN_MAIN_ORIGIN,products),shop=buildSiteSitemap(BCN_SHOP_ORIGIN,products);
  assert.ok(main.every(e=>new URL(e.url).origin===BCN_MAIN_ORIGIN));
  assert.ok(shop.every(e=>new URL(e.url).origin===BCN_SHOP_ORIGIN));
  const urls=shop.map(e=>e.url);
  assert.equal(new Set(urls).size,urls.length);
  assert.ok(urls.includes(`${BCN_SHOP_ORIGIN}/`));
  assert.ok(urls.includes(`${BCN_SHOP_ORIGIN}/?category=Seeds`));
  assert.ok(!urls.includes(`${BCN_SHOP_ORIGIN}/?category=Plants`));
  assert.ok(!urls.some(u=>/private|search=|sort=|variant=|returns-and-refunds/.test(u)));
  assert.ok(!urls.includes(`${BCN_SHOP_ORIGIN}/shop`));
  assert.ok(urls.includes(`${BCN_SHOP_ORIGIN}/shop/product/example-seeds`));
});

test("each robots response points to its own sitemap and keeps private checkout/admin/API exclusions",()=>{
  for(const origin of [BCN_MAIN_ORIGIN,BCN_SHOP_ORIGIN] as const){
    const robots=buildSiteRobots(origin);
    assert.equal(robots.host,origin);assert.equal(robots.sitemap,`${origin}/sitemap.xml`);
    const rule=(robots.rules as {allow:string;disallow:string[]}[])[0];
    assert.equal(rule.allow,"/");for(const path of ["/cart","/api","/admin","/account"])assert.ok(rule.disallow.includes(path));
  }
});

test("Shop structured data uses its own website/collection IDs while retaining the original organization identity",()=>{
  const main=buildHomepageStructuredData() as any,shop=buildShopHomepageStructuredData("/?category=Seeds") as any;
  assert.equal(main["@graph"].find((e:any)=>e["@type"]==="WebSite").url,BCN_MAIN_ORIGIN);
  assert.equal(shop["@graph"].find((e:any)=>e["@type"]==="WebSite").url,`${BCN_SHOP_ORIGIN}/`);
  assert.equal(shop["@graph"].find((e:any)=>e["@type"]==="CollectionPage").url,`${BCN_SHOP_ORIGIN}/?category=Seeds`);
  assert.equal(shop["@graph"][0]["@id"],`${BCN_MAIN_ORIGIN}/#organization`);
  const breadcrumbs=buildProductBreadcrumbList(product()) as any;
  assert.equal(breadcrumbs.itemListElement.length,2);
  assert.equal(breadcrumbs.itemListElement[0].item,`${BCN_SHOP_ORIGIN}/`);
  assert.equal(breadcrumbs.itemListElement[1].item,`${BCN_SHOP_ORIGIN}/shop/product/example-seeds`);
});

test("legacy /shop redirects target the Shop root only for known hosts and do not redirect products/cart/API routes",async()=>{
  const redirects=await nextConfig.redirects!();
  const rule=redirects.find(r=>r.source==="/shop")!;
  assert.equal(rule.destination,`${BCN_SHOP_ORIGIN}/`);assert.equal(rule.permanent,true);
  const condition=rule.has![0];assert.equal(condition.type,"host");
  const hosts=new RegExp(`^${condition.value}$`);
  for(const host of ["basecampnorthpa.com","www.basecampnorthpa.com","shop.basecampnorthpa.com"])assert.ok(hosts.test(host));
  for(const host of ["evil.example","basecampnorthpaxcom","shop.basecampnorthpa.com.evil.example"])assert.ok(!hosts.test(host));
  assert.ok(!redirects.some(r=>["/cart","/api","/shop/product/:slug"].includes(r.source)));
});
