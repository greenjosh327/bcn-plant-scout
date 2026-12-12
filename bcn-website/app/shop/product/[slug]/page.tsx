import { getProductAvailableInventory } from "@/lib/inventory";
import type { Metadata } from "next";
import { ProductPhoto } from "@/components/product-photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GoogleEcommerceTracker } from "@/components/google-ecommerce-tracker";
import { JsonLd } from "@/components/json-ld";
import { ProductCard } from "@/components/product-card";
import { ProductPurchasePanel } from "@/components/product-purchase-panel";
import { getVariationKey } from "@/lib/cart";
import { getCatalogProductBySlug, getRelatedCatalogProducts } from "@/lib/catalog-db";
import { productToGoogleAnalyticsItem } from "@/lib/marketing/google-analytics";
import { getProductImages } from "@/lib/product-images";
import { getProductProvenanceNote } from "@/lib/product-provenance";
import { buildNoindexMetadata, buildProductMetadata } from "@/lib/seo";
import { buildProductPageStructuredData } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ variant?: string | string[] }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getCatalogProductBySlug(resolvedParams.slug);

  if (!product) {
    return buildNoindexMetadata();
  }

  return buildProductMetadata(product);
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const resolvedParams = await params;
  const product = await getCatalogProductBySlug(resolvedParams.slug);
  if (!product) notFound();
  const requestedVariant = (await searchParams)?.variant;
  const selectedVariant = typeof requestedVariant === "string" ? product.variations?.find(variant => getVariationKey(variant) === requestedVariant) : undefined;
  if (requestedVariant !== undefined && !selectedVariant) notFound();
  const schemaProduct = selectedVariant ? { ...product, variations: [selectedVariant] } : product;

  const related = await getRelatedCatalogProducts(product);
  const growingFacts = [
    { label: "Hardiness", value: product.hardinessZones, enabled: product.showHardinessZones !== false },
    { label: "Sun", value: product.sunlight, enabled: product.showSunlight !== false },
    { label: "Soil", value: product.soil, enabled: product.showSoil !== false },
    { label: "Bloom or harvest season", value: product.bloomTime, enabled: product.showBloomTime !== false },
    { label: "Mature height", value: product.height, enabled: product.showHeight !== false },
    { label: "Spacing", value: product.spread, enabled: product.showSpread !== false },
    { label: "Native range", value: product.nativeStatus, enabled: product.showNativeStatus !== false },
    { label: "Wildlife value", value: product.wildlifeBenefits, enabled: product.showWildlifeBenefits !== false },
    { label: "Pollinator value", value: product.pollinatorBenefits, enabled: product.showPollinatorBenefits !== false },
    { label: "Host plant information", value: product.hostSpecies, enabled: product.showHostSpecies !== false }
  ]
    .map((fact) => ({ ...fact, value: displayValue(fact.value) }))
    .filter((fact) => fact.enabled && fact.value);

  const growingDetailBlocks = [
    { title: "Growing notes", value: displayValue(product.growingNotes) },
    { title: "Planting or germination instructions", value: displayValue(product.plantingInstructions) },
    { title: "Shipping notes", value: displayValue(product.shippingNotes) }
  ].filter((block) => block.value);

  const hasGrowingInformation = growingFacts.length > 0 || growingDetailBlocks.length > 0;
  const showSeedShippingNote = product.shippingClass === "seed_envelope";
  const provenanceNote = getProductProvenanceNote(product);
  const growingSectionClass =
    growingFacts.length > 0 && growingDetailBlocks.length > 0
      ? "mt-16 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]"
      : "mt-16 grid gap-6";
  const productImages = getProductImages(product);
  const bundleComponents = product.productType === "bundle" ? product.bundleComponents ?? [] : [];

  return (
    <main className="container py-12">
      <JsonLd data={buildProductPageStructuredData(schemaProduct)} />
      <GoogleEcommerceTracker
        eventName="view_item"
        params={{
          currency: "USD",
          value: selectedVariant?.price ?? product.price,
          items: [productToGoogleAnalyticsItem(product, selectedVariant)]
        }}
      />
      <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="grid gap-4">
          {productImages.map((image, index) => (
            <div key={`${image.url}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-sage">
              <ProductPhoto image={image} productName={product.name} sizes="(min-width: 1024px) 50vw, 100vw" />
            </div>
          ))}
        </div>
        <section>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-stone">{product.category}</p>
          <h1 className="mt-3 text-5xl font-black tracking-tight text-pine">{product.name}</h1>
          <p className="mt-2 text-xl italic text-stone">{product.scientificName}</p>
          <p className="mt-6 text-lg leading-8 text-ink/75">{product.description}</p>
          {provenanceNote ? (
            <p className="mt-5 rounded-md border border-rust/25 bg-sage/60 p-4 text-sm font-bold leading-6 text-pine">
              {provenanceNote}
            </p>
          ) : null}
          {product.variations && product.variations.length > 0 ? (
            <div className="mt-8 field-card p-4">
              <h2 className="text-lg font-black text-pine">Available options</h2>
              <div className="mt-4 grid gap-3">
                {product.variations.map((variation) => (
                  <div key={`${variation.sku}-${variation.name}`} className="flex items-start justify-between gap-4 rounded-md bg-sage/55 p-4">
                    <div>
                      <p className="font-black text-pine">{variation.name}</p>
                      {variation.sku ? <p className="mt-1 text-xs font-bold text-stone">SKU {variation.sku}</p> : null}
                    </div>
                    <div className="text-right">
                      <p className="font-black text-pine">${variation.price}</p>
                      <p className="mt-1 text-xs font-bold text-stone">
                        {getProductAvailableInventory(product, variation) > 0 ? `${getProductAvailableInventory(product, variation)} available` : "Sold out"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {bundleComponents.length > 0 ? (
            <div className="mt-8 field-card p-4">
              <h2 className="text-lg font-black text-pine">What&apos;s included</h2>
              <p className="mt-2 text-sm font-bold leading-6 text-stone">
                Each species is packaged and labeled separately. They are not mixed together in one bag.
              </p>
              <div className="mt-4 grid gap-3">
                {bundleComponents.map((component) => {
                  const componentProduct = component.componentProduct;
                  if (!componentProduct) return null;
                  const componentImage = getProductImages(componentProduct)[0];
                  return (
                    <Link
                      key={component.id}
                      href={`/shop/product/${componentProduct.slug}`}
                      className="group grid grid-cols-[64px_1fr] gap-3 rounded-md bg-sage/55 p-3 transition hover:bg-sage focus:outline-none focus:ring-2 focus:ring-rust/45"
                      aria-label={`View ${componentProduct.name}`}
                    >
                      <div className="relative aspect-square overflow-hidden rounded-md bg-sage">
                        {componentImage ? (
                          <ProductPhoto image={componentImage} productName={componentProduct.name} sizes="64px" />
                        ) : null}
                      </div>
                      <div>
                        <p className="font-black text-pine group-hover:text-rust">{componentProduct.name}</p>
                        {componentProduct.scientificName ? <p className="text-sm italic text-stone">{componentProduct.scientificName}</p> : null}
                        <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-stone">Approx. 25 seeds</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
          <ProductPurchasePanel key={selectedVariant ? getVariationKey(selectedVariant) : "default"} product={product} initialVariantKey={selectedVariant ? getVariationKey(selectedVariant) : undefined} />
          {showSeedShippingNote ? (
            <p className="mt-4 rounded-md bg-sage/60 p-4 text-sm font-bold leading-6 text-stone">
              Seed packets can ship by $2 Economy Seed Mail without tracking when they fit in one envelope. Tracked USPS options are available at checkout, and up to 12 seed packets usually fit in one envelope.
            </p>
          ) : null}
          <p className="mt-3 text-sm text-stone">Checkout runs through Stripe. A shipping address and supported shipping method are required before payment.</p>
        </section>
      </div>

      {hasGrowingInformation ? (
        <section className={growingSectionClass}>
          {growingFacts.length > 0 ? (
            <div className="field-card p-6">
              <h2 className="text-2xl font-black text-pine">Growing information</h2>
              <div className="mt-5 grid gap-3">
                {growingFacts.map((fact) => (
                  <div key={fact.label} className="rounded-md bg-sage/55 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-stone">{fact.label}</p>
                    <p className="mt-1 font-bold text-pine">{fact.value}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {growingDetailBlocks.length > 0 ? (
            <div className="grid gap-5">
              {growingDetailBlocks.map((block) => (
                <InfoBlock key={block.title} title={block.title}>{block.value}</InfoBlock>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-3xl font-black text-pine">Related products</h2>
            <Link href="/shop" className="font-black text-rust">Back to shop</Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ) : null}
    </main>
  );
}

const HIDDEN_PLACEHOLDER_VALUES = new Set([
  "See product description",
  "See product description for bloom and pollinator notes.",
  "Selected for nursery, wildlife, food forest, or restoration value.",
  "Shipping and pickup availability depends on item size, season, and live-plant condition."
]);

function displayValue(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || HIDDEN_PLACEHOLDER_VALUES.has(trimmed)) return "";
  return trimmed;
}

function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="field-card p-6">
      <h3 className="text-xl font-black text-pine">{title}</h3>
      <p className="mt-3 leading-7 text-ink/75">{children}</p>
    </article>
  );
}
