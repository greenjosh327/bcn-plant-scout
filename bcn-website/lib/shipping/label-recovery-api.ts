import { NextResponse } from "next/server";
import { jsonError, requireAdmin, selectOrderWithItems } from "../admin-api";
import { getSupabaseServiceClient } from "../supabase-service";
import { LabelRecoveryError, prepareLabelRecovery, purchaseLabelRecovery } from "./label-recovery";
import { ShippingConfigurationError } from "./shippo-provider";

export async function handleLabelRecovery(request: Request, orderId: string, action: "prepare" | "purchase",
  dependencies = { client: getSupabaseServiceClient, authorize: requireAdmin }) {
  try {
    if (!/^[a-f0-9-]{36}$/i.test(orderId)) return jsonError("A valid order ID is required.", 400);
    const db = dependencies.client();
    const admin = await dependencies.authorize(request, db);
    if ("error" in admin) return jsonError(admin.error || "Admin authorization failed.", admin.status || 403);
    const result = action === "prepare" ? await prepareLabelRecovery(db, orderId, {}, (await request.json().catch(()=>({})))?.packedOz) : await purchaseLabelRecovery(db, orderId, await request.json().catch(() => ({})));
    return NextResponse.json({ ...result, order: await selectOrderWithItems(db, orderId), labelPurchaseStatus: result.existing ? "purchased" : action === "purchase" ? "purchased" : "ready" });
  } catch (error) {
    if (error instanceof ShippingConfigurationError) return jsonError(error.message, 503);
    if (error instanceof LabelRecoveryError) return jsonError(error.message, error.status);
    console.error("Shipping label recovery failed.", { action, errorType: error instanceof Error ? error.name : "unknown" });
    return jsonError("Shipping label safety checks could not complete. Review configuration and provider records before retrying.", 503);
  }
}
