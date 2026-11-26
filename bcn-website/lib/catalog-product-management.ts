import { NextResponse } from "next/server";
import { jsonError, requireAdmin, type SupabaseServiceClient } from "./admin-api";
import { getSupabaseServiceClient } from "./supabase-service";

export type ProductDeletionInspection = {
  productId: string;
  name: string;
  active: boolean;
  canDelete: boolean;
  blockers: Array<{ code: string; count: number; message: string }>;
};

type Dependencies = {
  getClient: () => SupabaseServiceClient;
  authorize: typeof requireAdmin;
};

export async function manageCatalogProduct(
  request: Request,
  productId: string,
  dependencies: Dependencies = { getClient: getSupabaseServiceClient, authorize: requireAdmin }
) {
  try {
    const client = dependencies.getClient();
    const admin = await dependencies.authorize(request, client);
    if ("error" in admin) return jsonError(admin.error || "Admin authorization failed.", admin.status);
    if (!productId || productId.length > 200) return jsonError("A valid product ID is required.");
    if (!["GET", "DELETE", "PATCH"].includes(request.method)) return jsonError("Method not allowed.", 405);

    if (request.method === "PATCH") {
      const body = await request.json();
      if (body.action !== "archive") return jsonError("Unsupported product action.");
      const { data, error } = await client.from("products")
        .update({ active: false }).eq("id", productId).select("id,active").maybeSingle();
      if (error) return jsonError("Could not archive the product. No inventory was changed.", 500);
      return data ? NextResponse.json({ product: data }) : jsonError("Product not found.", 404);
    }

    const { data, error } = await client.rpc("inspect_bcn_product_deletion", { p_product_id: productId });
    if (error) return jsonError("Product dependency checks are unavailable. Apply the reviewed catalog migration before deleting products.", 503);
    const inspection = data as ProductDeletionInspection | null;
    if (!inspection) return jsonError("Product not found.", 404);
    if (request.method === "GET") return NextResponse.json(inspection, { headers: { "Cache-Control": "no-store" } });

    const body = await request.json();
    if (body.confirmation !== productId) return jsonError("Confirm the exact product before deleting it.");
    if (!inspection.canDelete) {
      return NextResponse.json({ error: "Product has protected dependencies. Archive or hide it instead.", blockers: inspection.blockers }, { status: 409 });
    }
    // The database trigger rechecks dependencies atomically and closes the preflight race.
    const result = await client.from("products").delete().eq("id", productId).select("id").maybeSingle();
    if (result.error) {
      return jsonError(result.error.code === "23503"
        ? "Dependencies changed or another record references this product. Archive or hide it instead."
        : "Product deletion failed; the product was not removed.", result.error.code === "23503" ? 409 : 500);
    }
    if (!result.data) return jsonError("Product not found.", 404);
    // Keep storage objects: another product may reuse a photo, and retained assets aid recovery.
    return NextResponse.json({ deletedProductId: result.data.id, photoFilesRetained: true });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError("Invalid request body.");
    return jsonError("Product management is unavailable. No product was deleted.", 503);
  }
}
