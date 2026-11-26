import Image from "next/image";
import type { ProductImage } from "@/lib/types";

export function ProductPhoto({image,productName,sizes}:{image:ProductImage;productName:string;sizes?:string}) {
  if (image.isFallback) return (
    <div role="img" aria-label={`Product photo unavailable for ${productName}`} className="absolute inset-0 flex items-center justify-center bg-sage p-4 text-center text-sm font-bold text-pine">
      Product photo coming soon
    </div>
  );
  return <Image src={image.url} alt={image.altText} fill className="object-cover" sizes={sizes} />;
}
