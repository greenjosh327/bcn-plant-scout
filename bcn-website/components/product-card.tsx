import { getProductAvailableInventory } from "@/lib/inventory";
import { formatMoney } from "@/lib/cart";
import {canPurchaseShippingProduct} from "@/lib/shipping/shipping-only";
import { ProductPhoto } from "@/components/product-photo";
import Link from "next/link";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { productToGoogleAnalyticsItem } from "@/lib/marketing/google-analytics";
import { getProductCardProvenance } from "@/lib/product-provenance";
import { getPrimaryProductImage } from "@/lib/product-images";
import type { Product } from "@/lib/types";
import {BCN_SHOP_ORIGIN} from "@/lib/storefront";

export function ProductCard({ product }: { product: Product }) {
  const variants = product.variations ?? [];
  const availableVariants = variants.filter(v => getProductAvailableInventory(product,v)>0);
  const inventory = variants.length ? Math.max(0,...variants.map(v=>getProductAvailableInventory(product,v))) : getProductAvailableInventory(product);
  const displayedPrice = variants.length ? Math.min(...(availableVariants.length ? availableVariants : variants).map(v=>v.price)) : product.price;
  const primaryImage = getPrimaryProductImage(product);
  const provenance = getProductCardProvenance(product);
  const variationLabel =
    product.variations && product.variations.length > 1
      ? `${product.variations.length} options`
      : product.variations?.[0]?.name;

  return (
    <article className="field-card overflow-hidden">
      <Link href={`${BCN_SHOP_ORIGIN}/shop/product/${product.slug}`}>
        <div className="relative aspect-[4/3] bg-sage">
          <ProductPhoto
            image={primaryImage}
            productName={product.name}
            sizes="(min-width: 900px) 33vw, 100vw"
          />
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-stone">
                {product.category}
              </p>
              <h3 className="mt-2 text-2xl font-black text-pine">{product.name}</h3>
              <p className="mt-1 italic text-stone">{product.scientificName}</p>
            </div>
            <p className="rounded-full bg-sage px-3 py-1 text-sm font-black text-pine">
              {variants.length > 1 ? "From " : ""}{formatMoney(displayedPrice)}
            </p>
          </div>
          <p className="mt-4 line-clamp-3 text-sm leading-6 text-ink/75">{product.description}</p>
          {provenance ? (
            <p className="mt-3 text-sm font-bold leading-6 text-pine">{provenance}</p>
          ) : null}
          <p className="mt-5 text-sm font-black text-rust">
            {inventory > 0 ? `${inventory} available` : "Sold out"}
          </p>
          {product.productType === "bundle" ? (
            <p className="mt-2 text-xs font-black uppercase tracking-[0.14em] text-stone">
              Bundle
            </p>
          ) : null}
          {variationLabel ? (
            <p className="mt-2 text-xs font-black uppercase tracking-[0.14em] text-stone">
              {variationLabel}
            </p>
          ) : null}
        </div>
      </Link>
      <div className="px-5 pb-5">
        {product.variations && product.variations.length > 0 ? (
          <Link href={`${BCN_SHOP_ORIGIN}/shop/product/${product.slug}`} className="button button-primary w-full">
            {canPurchaseShippingProduct(product) ? "Choose options" : "View details"}
          </Link>
        ) : (
          <AddToCartButton
            productId={product.id}
            disabled={!canPurchaseShippingProduct(product) || inventory <= 0 || product.hasVariants === true}
            disabledLabel={canPurchaseShippingProduct(product) ? "Sold Out" : "Unavailable for online shipping"}
            className="button button-primary w-full"
            analyticsItem={productToGoogleAnalyticsItem(product)}
            analyticsValue={product.price}
          />
        )}
      </div>
    </article>
  );
}
