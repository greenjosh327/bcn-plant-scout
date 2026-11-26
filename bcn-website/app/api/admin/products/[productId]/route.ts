import { manageCatalogProduct } from "@/lib/catalog-product-management";

export const runtime = "nodejs";
type Context = { params: Promise<{ productId: string }> };
async function handle(request: Request, context: Context) {
  const { productId } = await context.params;
  return manageCatalogProduct(request, productId);
}
export const GET = handle;
export const DELETE = handle;
export const PATCH = handle;
