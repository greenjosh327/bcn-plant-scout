import { planSeeds, standardSeedPlan } from "./seed-v2";
import { createHash } from "node:crypto";
import type { SupabaseServiceClient } from "../admin-api";
import { normalizeShippingAddress } from "./address";
import { getShippingRuntimeConfig } from "./server";
import { getLabelRetryEligibility, type LabelPurchaseOrder } from "./label-purchase";
import { findShippoOrderTransactions, getShipFromAddress, getShippoQuoteRates, getShippoToken,
  inspectShippoSender, purchaseShippoLabelFromRate, ShippingConfigurationError, type ShippoLabelPurchase } from "./shippo-provider";
import type { BuiltShippingPackage, ShippingSettings } from "./types";

type Row = Record<string, unknown>;
type RecoveryOrder = Omit<LabelPurchaseOrder, 'label_metadata'> & {
  id: string; package_plan: BuiltShippingPackage[]; currency: string; total: unknown; shipping_method_code: string;
  validated_shipping_address?: Parameters<typeof normalizeShippingAddress>[0]; shipping_address?: Parameters<typeof normalizeShippingAddress>[0];
  shippo_shipment_ids?: unknown; label_rate_ids?: unknown; tracking_urls?: unknown;
  label_refund_status?: string;
  label_purchased_at?: string | null;
  label_metadata?: { purchases?: Array<{ transactionId?: string; status?: string }>; recovery_attempts?: unknown } | null;
};
export class LabelRecoveryError extends Error {
  constructor(message: string, public status = 409) { super(message); }
}
export type LabelProposal = {
  packedOz?:number;
  rateIds: string[]; shipmentIds: string[]; amountCents: number; currency: "usd";
  method: string; fingerprint: string; previousSenders: Awaited<ReturnType<typeof inspectShippoSender>>;
};
type Dependencies = {
  config: typeof getShippingRuntimeConfig;
  transactions: typeof findShippoOrderTransactions;
  quote: typeof getShippoQuoteRates;
  inspect: typeof inspectShippoSender;
  purchase: typeof purchaseShippoLabelFromRate;
};
const defaults: Dependencies = { config: getShippingRuntimeConfig, transactions: findShippoOrderTransactions,
  quote: getShippoQuoteRates, inspect: inspectShippoSender, purchase: purchaseShippoLabelFromRate };
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && Boolean(v)) : [];
const unique = (values: string[]) => [...new Set(values)];
const success = (p: ShippoLabelPurchase) => p.status === "SUCCESS";
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

export function labelOrderFingerprint(order: RecoveryOrder, settings: ShippingSettings) {
  return hash({ sender: getShipFromAddress(settings), destination: normalizeShippingAddress(order.package_plan[0]?.seedV2 ? order.shipping_address : order.validated_shipping_address ?? order.shipping_address),
    packages: order.package_plan, method: order.shipping_method_code!, payment: order.payment_status,
    fulfillment: order.fulfillment_type, total: order.total, currency: order.currency });
}

async function loadOrder(db: SupabaseServiceClient, id: string): Promise<RecoveryOrder> {
  const { data, error } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (error) throw new LabelRecoveryError("Could not load order for label safety checks.", 503);
  if (!data) throw new LabelRecoveryError("Order was not found.", 404);
  return data as RecoveryOrder;
}

function validateOrder(order: RecoveryOrder) {
  const result = getLabelRetryEligibility(order);
  if (!result.eligible) throw new LabelRecoveryError(result.reason);
  if (!Array.isArray(order.package_plan) || order.package_plan.length === 0) throw new LabelRecoveryError("Saved package plan is missing. Review packing before preparing a label.");
  if (String(order.currency).toLowerCase() !== "usd") throw new LabelRecoveryError("Only USD label approvals are supported.");
}

async function config(deps: Dependencies) {
  const runtime = await deps.config();
  if (!runtime.settings.shippoEnabled || runtime.settings.liveRatesMaintenanceMode || !getShippoToken()) {
    throw new ShippingConfigurationError("Shippo label service is disabled or its API token is missing.");
  }
  getShipFromAddress(runtime.settings); // Check contact and postal configuration before any provider POST.
  return runtime.settings;
}

function historyPatch(order: RecoveryOrder, purchases: ShippoLabelPurchase[], attemptId: string) {
  const oldMetadata = order.label_metadata ?? {};
  const prior = Array.isArray(oldMetadata.purchases) ? oldMetadata.purchases : [];
  const all = [...prior, ...purchases.filter(p => !prior.some((v) => v.transactionId === p.transactionId))];
  const successful = purchases.filter(success);
  return {
    label_provider: "shippo",
    label_transaction_ids: unique([...strings(order.label_transaction_ids), ...purchases.map(p => p.transactionId).filter(Boolean)]),
    label_rate_ids: unique([...strings(order.label_rate_ids), ...purchases.map(p => p.rateId).filter(Boolean)]),
    label_urls: unique([...strings(order.label_urls), ...successful.map(p => p.labelUrl).filter(Boolean)]),
    tracking_numbers: unique([...strings(order.tracking_numbers), ...successful.map(p => p.trackingNumber).filter(Boolean)]),
    tracking_urls: unique([...strings(order.tracking_urls), ...successful.map(p => p.trackingUrl).filter(Boolean)]),
    label_metadata: { ...oldMetadata, purchases: all, recovery_attempts: unique([...strings(oldMetadata.recovery_attempts), attemptId]) },
    label_file_type: process.env.SHIPPO_LABEL_FILE_TYPE || "PDF_4x6",
    label_purchase_test_mode: purchases.some(p => p.test)
  };
}

async function reconcile(db: SupabaseServiceClient, order: RecoveryOrder, deps: Dependencies) {
  const { data: attempts, error } = await db.from("shipping_label_attempts").select("proposal,purchases").eq("order_id", order.id);
  if (error) throw new LabelRecoveryError("Durable label history is unavailable. Verify the label recovery migration before retrying.", 503);
  const attemptTransactions = (attempts ?? []).flatMap(row => Array.isArray(row.purchases) ? row.purchases.map((p: Row) => p.transactionId).filter((v: unknown): v is string => typeof v === "string" && Boolean(v)) : []);
  const attemptRates = (attempts ?? []).flatMap(row => strings(row.proposal?.rateIds));
  const purchases = await deps.transactions({ orderId: order.id, transactionIds: unique([...strings(order.label_transaction_ids), ...attemptTransactions]),
    rateIds: unique([...strings(order.shippo_rate_ids), ...strings(order.label_rate_ids), ...attemptRates]) });
  const existing = purchases.filter(success);
  if (existing.length) {
    // Never purchase again. Persist provider receipts when a prior save was interrupted.
    const complete = existing.length === order.package_plan.length && existing.every(p => p.labelUrl && p.trackingNumber);
    const { error } = await db.from("orders").update({ ...historyPatch(order, existing, "provider-reconciliation"),
      label_purchase_status: complete ? "purchased" : "failed", label_purchase_error: complete ? null : "A partial or incomplete successful label purchase exists. Manual review required.",
      ...(complete ? { label_purchased_at: order.label_purchased_at || new Date().toISOString(), tracking_status: "PRE_TRANSIT" } : {})
    }).eq("id", order.id);
    if (error) throw new LabelRecoveryError("Existing provider label found, but its receipt could not be saved. Do not buy another label.", 503);
    return { existing: true as const, complete };
  }
  if (purchases.some(p => p.status !== "ERROR")) throw new LabelRecoveryError("A pending, refunded or uncertain provider transaction requires manual review. No new label was purchased.");
  return null;
}

async function saveAttempt(db: SupabaseServiceClient, id: string, values: Row) {
  const { error } = await db.from("shipping_label_attempts").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new LabelRecoveryError("Could not save label attempt. Its purchase lock remains protected; reconcile before retrying.", 503);
}

function checkPackedWeight(order:RecoveryOrder, value:unknown) {
  const pkg=order.package_plan[0];
  if (!pkg?.seedV2?.weightLimit) return undefined;
  if (typeof value!=="number" || !Number.isFinite(value) || value<=2 || value>pkg.weightOz) {
    throw new LabelRecoveryError("Weigh the sealed 10 × 6 × 2 inch box. Enter its total ounces above 2 and at most 16, or hold for review.",400);
  }
  return value;
}

export async function prepareLabelRecovery(db: SupabaseServiceClient, orderId: string, dependencies: Partial<Dependencies> = {}, measuredOz?:unknown) {
  const deps = { ...defaults, ...dependencies };
  const order = await loadOrder(db, orderId);
  validateOrder(order);
  const settings = await config(deps);
  verifySeedPlan(order,settings);
  const recovered = await reconcile(db, order, deps);
  if (recovered) return recovered;
  const packedOz=checkPackedWeight(order,measuredOz);
  await db.from("shipping_label_attempts").update({ status: "expired" }).eq("order_id", orderId)
    .in("status", ["preparing", "ready"]).lt("expires_at", new Date().toISOString());
  const { data: ready } = await db.from("shipping_label_attempts").select("*").eq("order_id", orderId)
    .eq("status", "ready").gt("expires_at", new Date().toISOString()).maybeSingle();
  if (ready?.proposal?.fingerprint === labelOrderFingerprint(order, settings) && ready.proposal.packedOz===packedOz) return { existing: false as const, proposalId: ready.id, expiresAt: ready.expires_at, ...ready.proposal as LabelProposal };
  if (ready) await saveAttempt(db, ready.id, { status: "expired" });
  const { data: attempt, error } = await db.from("shipping_label_attempts").insert({ order_id: orderId, status: "preparing" }).select("*").single();
  if (error || !attempt) throw new LabelRecoveryError(error?.code === "23505" ? "An active label approval or uncertain purchase already exists. Reconcile it before retrying." : "The durable label safety record is unavailable. Verify the shipping label migration before retrying.", error?.code === "23505" ? 409 : 503);
  try {
    const previousSenders = await deps.inspect(strings(order.shippo_shipment_ids));
    const quote = await deps.quote({ settings, packages: packedOz ? [{...order.package_plan[0],weightOz:packedOz}] : order.package_plan,
      destinationAddress: normalizeShippingAddress(order.package_plan[0]?.seedV2 ? order.shipping_address : order.validated_shipping_address ?? order.shipping_address) });
    if (!quote.providerAvailable || !["validated", "corrected"].includes(quote.validationStatus)) {
      throw new LabelRecoveryError("A corrected shipment could not be quoted. Verify the shipping configuration and destination; no label was purchased.", 502);
    }
    const selected = (order.package_plan as BuiltShippingPackage[]).map(pkg => {
      const rates = quote.packageRates.find(group => group.packageKey === pkg.packageKey)?.rates
        .filter(rate => rate.methodCode === order.shipping_method_code && rate.currency === "usd") ?? [];
      const rate = rates.sort((a, b) => a.amountCents - b.amountCents)[0];
      if (!rate || !rate.rateId || !Number.isSafeInteger(rate.amountCents) || rate.amountCents <= 0) throw new LabelRecoveryError("A fresh equivalent USPS service rate is unavailable. No substitute service was selected.", 502);
      return rate;
    });
    const proposal: LabelProposal = { ...(packedOz ? {packedOz}:{}), rateIds: selected.map(r => r.rateId), shipmentIds: selected.map(r => r.shipmentId),
      amountCents: selected.reduce((sum, r) => sum + r.amountCents, 0), currency: "usd", method: order.shipping_method_code,
      fingerprint: labelOrderFingerprint(order, settings), previousSenders };
    await saveAttempt(db, attempt.id, { status: "ready", proposal });
    return { existing: false as const, proposalId: attempt.id, expiresAt: attempt.expires_at, ...proposal };
  } catch (error) {
    await saveAttempt(db, attempt.id, { status: "failed" });
    throw error;
  }
}

export async function purchaseLabelRecovery(db: SupabaseServiceClient, orderId: string,
  approval: { proposalId?: string; approvedAmountCents?: number }, dependencies: Partial<Dependencies> = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!approval.proposalId || !Number.isSafeInteger(approval.approvedAmountCents)) throw new LabelRecoveryError("Prepare a fresh label rate and approve its exact cost before purchasing.", 400);
  const order = await loadOrder(db, orderId);
  validateOrder(order);
  const settings = await config(deps);
  verifySeedPlan(order,settings);
  const recovered = await reconcile(db, order, deps);
  if (recovered) return recovered;
  const { data: attempt, error } = await db.from("shipping_label_attempts").select("*").eq("id", approval.proposalId).eq("order_id", orderId).maybeSingle();
  const proposal = attempt?.proposal as LabelProposal | undefined;
  if (error || !proposal || attempt.status !== "ready" || new Date(attempt.expires_at).getTime() <= Date.now()) throw new LabelRecoveryError("This label approval is missing, expired or already used. Prepare a fresh rate.");
  checkPackedWeight(order,proposal.packedOz);
  if (order.package_plan[0]?.seedV2 && (proposal.rateIds.length !== 1 || !proposal.rateIds[0] ||
      proposal.method !== "usps_ground_advantage" || proposal.currency !== "usd" || proposal.amountCents <= 0)) {
    throw new LabelRecoveryError("Review the single-package Ground Advantage quote before buying postage.");
  }
  if (proposal.amountCents !== approval.approvedAmountCents || proposal.fingerprint !== labelOrderFingerprint(order, settings)) {
    throw new LabelRecoveryError("The approved cost or shipping configuration changed. Prepare and approve a fresh rate.");
  }
  const { data: locked, error: lockError } = await db.from("shipping_label_attempts").update({ status: "purchasing" })
    .eq("id", attempt.id).eq("status", "ready").select("id").maybeSingle();
  if (lockError || !locked) throw new LabelRecoveryError("This label approval is already being purchased. No duplicate request was sent.");
  const { data: reserved, error: reserveError } = await db.from("orders").update({ label_purchase_status: "purchasing", label_purchase_error: null })
    .eq("id", orderId).eq("payment_status","paid").eq("order_status",order.order_status).eq("label_purchase_status", order.label_purchase_status).select("id").maybeSingle();
  if (reserveError || !reserved) {
    await saveAttempt(db, attempt.id, { status: "failed" });
    throw new LabelRecoveryError("The order label status changed. Reload before retrying.");
  }
  const purchases: ShippoLabelPurchase[] = [];
  try {
    for (const rateId of proposal.rateIds) {
      // Never automatically retry this POST: a timeout has an ambiguous financial outcome.
      const purchase = await deps.purchase({ rateId, metadata: `bcn_order:${orderId}` });
      purchases.push(purchase);
      await saveAttempt(db, attempt.id, { purchases });
      if (purchase.status !== "SUCCESS") break;
    }
    const complete = purchases.length === proposal.rateIds.length && purchases.every(p => success(p) && p.transactionId && p.labelUrl && p.trackingNumber);
    const definite = purchases.every(p => p.status === "ERROR" || (success(p) && p.labelUrl && p.trackingNumber));
    const state = complete ? "purchased" : definite ? "failed" : "unknown";
    const { error: updateError } = await db.from("orders").update({ ...historyPatch(order, purchases, attempt.id),
      ...(complete && order.package_plan[0]?.seedV2 ? {label_metadata:{
        ...historyPatch(order,purchases,attempt.id).label_metadata,postageCents:proposal.amountCents,packedOz:proposal.packedOz
      }} : {}),
      label_purchase_status: complete ? "purchased" : state === "unknown" ? "purchasing" : "failed",
      label_purchase_error: complete ? null : "The label was not fully completed. Provider reconciliation is required before another purchase.",
      ...(complete ? { label_purchased_at: new Date().toISOString(), tracking_status: "PRE_TRANSIT" } : {})
    }).eq("id", orderId);
    if (updateError) throw new Error("Label receipt could not be saved.");
    await saveAttempt(db, attempt.id, { status: state, purchases });
    if (!complete) throw new LabelRecoveryError("Label purchase was not completed. No automatic second purchase will be attempted.", 502);
    return { existing: false as const, purchased: true };
  } catch (error) {
    // Explicit ERROR responses are safe to quote again. Any missing response/save is quarantined.
    if (!(error instanceof LabelRecoveryError && error.status === 502)) {
      await saveAttempt(db, attempt.id, { status: "unknown", purchases });
    }
    throw error instanceof LabelRecoveryError ? error : new LabelRecoveryError("Label purchase outcome is uncertain. Reconcile the provider transaction before retrying; no automatic purchase retry was sent.", 503);
  }
}
function verifySeedPlan(order:RecoveryOrder, settings:ShippingSettings) {
  const pkg = order.package_plan[0];
  if (!pkg?.seedV2) return;
  const fresh = pkg.seedV2.weightLimit
    ? (settings.standardSeedShipping && standardSeedPlan(pkg.seedV2.inputs)?.packages[0])
    : planSeeds(pkg.seedV2.inputs, settings.seedProfiles ?? []).packages[0];
  if (!fresh || order.package_plan.length !== 1 || fresh.packagePresetCode !== pkg.packagePresetCode ||
      fresh.weightOz !== pkg.weightOz || fresh.lengthIn !== pkg.lengthIn || fresh.widthIn !== pkg.widthIn ||
      fresh.heightIn !== pkg.heightIn || (order.label_refund_status && order.label_refund_status !== "not_requested")) {
    throw new LabelRecoveryError("Package approval or refund status changed. Review before shipping.");
  }
}

// Only invoked by the winning Stripe order insert, never by replay or Admin.
export async function autoSeedLabel(db:SupabaseServiceClient,id:string,dependencies:Partial<Dependencies>={},stripeLive=false) {
  const order = await loadOrder(db,id);
  const seed = order.package_plan?.[0]?.seedV2;
  if (!seed || seed.weightLimit || order.shipping_method_code !== "usps_ground_advantage" || order.payment_status !== "paid" ||
      order.order_status !== "new" || order.label_purchase_status !== "not_started" ||
      order.label_transaction_ids?.length || order.label_purchased_at || order.label_metadata?.purchases?.length ||
      !seed.postageCents || !Number.isSafeInteger(seed.postageCents) || seed.postageCents < 1 || seed.postageCents > 800) return;
  const deps = {...defaults,...dependencies};
  const settings = await config(deps);
  if (stripeLive !== (settings.shippoMode === "live") || !settings.allowedUspsServiceLevels.includes("usps_ground_advantage") || !settings.automaticLabelPurchase || !settings.groundAdvantageEnabled ||
      !getShippoToken()?.startsWith(settings.shippoMode === "live" ? "shippo_live_" : "shippo_test_")) return;
  const checked = {...deps,config:async()=>({settings,packagePresets:[]})};
  const proposal = await prepareLabelRecovery(db,id,checked);
  if (proposal.existing) return;
  if (proposal.amountCents > 800 || proposal.rateIds.length !== 1 || !Number.isSafeInteger(proposal.amountCents) || proposal.amountCents <= 0) {
    await db.from("orders").update({label_purchase_error:"Review fresh postage of $" + (proposal.amountCents/100).toFixed(2) + " before purchase."})
      .eq("id",id).eq("label_purchase_status","not_started");
    return;
  }
  await purchaseLabelRecovery(db,id,{proposalId:proposal.proposalId,approvedAmountCents:proposal.amountCents},
    checked);
}
