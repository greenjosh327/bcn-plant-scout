import Link from "next/link";
import {JsonLd} from "@/components/json-ld";
import {ProductCard} from "@/components/product-card";
import {SectionHeading} from "@/components/section-heading";
import {shopCategories,type ShopSearchParams} from "@/lib/catalog-navigation";
import {loadShopPageData} from "@/lib/shop-page-data";
import {buildShopHomepageStructuredData} from "@/lib/structured-data";
import {BCN_SHOP_ORIGIN} from "@/lib/storefront";

export async function ShopCatalog({searchParams}: {searchParams?:Promise<ShopSearchParams>}){
  const {selection,products}=await loadShopPageData(await searchParams??{});
  const heading=selection.category==="Seeds"?"Seeds and seed collections":selection.category==="Plants"?"Nursery plants":selection.category==="Cuttings"?"Plant cuttings":"Native plants, tree seeds, and nursery products";
  return <main className="container py-12">
    <JsonLd data={buildShopHomepageStructuredData(selection.canonicalPath)} />
    <SectionHeading as="h1" eyebrow="Shop" title={heading}>
      Browse available Base Camp North nursery inventory. Seed packets are small-batch lots gathered, processed, and packed by Josh with help from a few friends in Pennsylvania.
    </SectionHeading>
    <nav aria-label="Shop categories" className="mb-6 flex flex-wrap gap-4 text-sm font-bold text-pine">
      <Link className="underline underline-offset-4" href={`${BCN_SHOP_ORIGIN}/`}>All products</Link>
      {shopCategories.map(category=><Link key={category} className="underline underline-offset-4" href={`${BCN_SHOP_ORIGIN}/?${new URLSearchParams({category})}`}>{category}</Link>)}
    </nav>
    <form action="/" className="field-card mb-8 grid gap-4 p-4 md:grid-cols-[1fr_180px_180px_auto]">
      <input className="rounded-md border border-pine/20 bg-white px-4 py-3" aria-label="Search products" name="search" placeholder="Search species, notes, tags..." defaultValue={selection.search} />
      <select className="rounded-md border border-pine/20 bg-white px-4 py-3" aria-label="Product category" name="category" defaultValue={selection.category}>
        {["All","Plants","Cuttings","Seeds"].map(option=><option key={option}>{option}</option>)}
      </select>
      <select className="rounded-md border border-pine/20 bg-white px-4 py-3" aria-label="Sort products" name="sort" defaultValue={selection.sort}>
        <option value="featured">Featured</option><option value="name">Name</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
      </select>
      <button className="button button-primary" type="submit">Filter</button>
    </form>
    <div className="grid gap-6 md:grid-cols-3">{products.map(product=><ProductCard key={product.id} product={product}/>)}</div>
  </main>;
}
