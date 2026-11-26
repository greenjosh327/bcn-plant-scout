import type { Metadata } from "next";
import {headers} from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { getFeaturedArticles } from "@/lib/articles";
import { getFeaturedCatalogProducts } from "@/lib/catalog-db";
import { buildPageMetadata } from "@/lib/seo";
import { buildHomepageStructuredData } from "@/lib/structured-data";
import { pageVisible } from "@/lib/challenge/server";
import {ShopCatalog} from "@/components/shop-catalog";
import {BCN_SHOP_ORIGIN,getBcnSiteOrigin} from "@/lib/storefront";
import {getShopPageMetadata} from "@/lib/shop-page-data";
import type {ShopSearchParams} from "@/lib/catalog-navigation";

export const dynamic = "force-dynamic";

const nurseryMetadata: Metadata = buildPageMetadata({
  title: "Base Camp North Native Tree Seeds and Plants in Pennsylvania",
  description:
    "Base Camp North offers native tree seeds, nursery plants, wildlife food trees, and habitat planting supplies from Pennsylvania.",
  path: "/"
});

type HomePageProps={searchParams?:Promise<ShopSearchParams>};
export async function generateMetadata({searchParams}:HomePageProps):Promise<Metadata>{
  return getBcnSiteOrigin((await headers()).get("host"))===BCN_SHOP_ORIGIN
    ?getShopPageMetadata(await searchParams??{}) :nurseryMetadata;
}

const reasons = [
  ["Native plants", "Species chosen for local habitat value, not just shelf appeal."],
  ["Responsibly propagated", "Seed, cuttings, and nursery stock handled with careful records."],
  ["Habitat restoration", "Plants that feed pollinators, wildlife, and long-term resilience."],
  ["Small family business", "Grown with field notes, muddy boots, and direct accountability."]
];

const jumpLinks = [
  ["Shop Native Plants", "/shop", "Plants, seeds, cuttings, and seasonal nursery inventory."],
  ["Plant Scout App", "https://scout.basecampnorthpa.com", "The field companion for saving plant finds and return visits."],
  ["Field Notes", "/articles", "Propagation notes, species writeups, and practical restoration lessons."]
];

export default async function HomePage({searchParams}:HomePageProps) {
  if(getBcnSiteOrigin((await headers()).get("host"))===BCN_SHOP_ORIGIN)return <ShopCatalog searchParams={searchParams}/>;
  const featured = await getFeaturedCatalogProducts();
  const featuredArticles = getFeaturedArticles(3);

  return (
    <main>
      <JsonLd data={buildHomepageStructuredData()} />
      <section className="bg-parchment">
        <div className="container grid gap-10 py-12 md:grid-cols-[1.05fr_0.95fr] md:py-20">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-stone">
              Base Camp North
            </p>
            <h1 className="mt-5 text-5xl font-black tracking-tight text-pine md:text-7xl">
              Native plants for practical restoration.
            </h1>
            <p className="mt-6 max-w-2xl text-xl leading-9 text-ink/75">
              A Pennsylvania nursery focused on native trees, nut species, pollinator
              plants, seed collection, and practical habitat work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="button button-primary" href="/shop">
                Shop Plants
              </Link>
              <Link className="button button-secondary" href="/contact">
                Contact BCN
              </Link>
            </div>
          </div>
          <div className="field-card overflow-hidden bg-white p-4 shadow-soft">
            <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-sage">
              <Image
                src="/images/scout-greenhouse-tools.webp"
                alt="Nursery field kit with greenhouse tools"
                fill
                priority
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {pageVisible() ? <section className="container pt-10" aria-labelledby="giveaway-promo-title"><div className="field-card grid gap-5 bg-sage/60 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
        <div><p className="text-xs font-black uppercase tracking-widest text-rust">Coming Soon — Entries Not Yet Open</p><h2 id="giveaway-promo-title" className="mt-2 text-2xl font-black text-pine">🌱 Weekly Plant Scout Giveaway!</h2><p className="mt-3 max-w-3xl leading-7 text-ink/80">Save 10 plants in BCN Plant Scout during the week and receive an entry into our drawing for 3 free seed packs!</p><p className="mt-2 text-sm font-bold text-pine">No purchase necessary. Free alternative entry available.</p></div>
        <a className="button button-primary" href="/plant-scout-challenge">View the Weekly Giveaway</a>
      </div></section> : null}
      <section className="container py-12">
        <SectionHeading eyebrow="Start here" title="Base Camp North jump-off points">
          One front door for the nursery, Plant Scout app, and field notes.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-3">
          {jumpLinks.map(([title, href, text]) => (
            <Link key={title} href={href} className="field-card block p-6 transition hover:border-rust/50 hover:bg-white">
              <h2 className="text-xl font-black text-pine">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-ink/70">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container py-16">
        <SectionHeading eyebrow="Featured inventory" title="Plants, cuttings, and seeds">
          Start with nursery stock that fits woodland edges, wildlife plantings, food
          forests, and backyard restoration projects.
        </SectionHeading>
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="container py-8">
        <div className="grid gap-4 md:grid-cols-4">
          {reasons.map(([title, text]) => (
            <article key={title} className="field-card p-6">
              <h3 className="text-xl font-black text-pine">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-ink/70">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container py-12">
        <SectionHeading eyebrow="Latest articles" title="Field notes and growing guides">
          Propagation notes, seed timing, native plant profiles, and practical restoration lessons from Base Camp North.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-3">
          {featuredArticles.map((article) => (
            <Link key={article.slug} href={`/articles/${article.slug}`} className="field-card block p-6 transition hover:border-rust/50 hover:bg-white">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-stone">{article.readingMinutes} min read</p>
              <h2 className="mt-3 text-2xl font-black text-pine">{article.title}</h2>
              <p className="mt-4 text-sm leading-6 text-ink/70">{article.excerpt}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
