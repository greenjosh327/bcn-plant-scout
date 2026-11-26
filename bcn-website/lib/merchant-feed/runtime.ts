import { getSupabaseServiceClient } from "../supabase-service";
import { DEFAULT_PACKAGE_PRESETS, DEFAULT_SHIPPING_SETTINGS, normalizeShippingSettings } from "../shipping/config";
import type { ShippingPackagePreset, ShippingSettings } from "../shipping/types";

function normalizePreset(row: Record<string, unknown>): ShippingPackagePreset {
  return {
    id: String(row.id),
    name: String(row.name),
    code: String(row.code),
    length_in: Number(row.length_in),
    width_in: Number(row.width_in),
    height_in: Number(row.height_in),
    empty_weight_oz: Number(row.empty_weight_oz) || 0,
    maximum_weight_oz: Number(row.maximum_weight_oz),
    allowed_shipping_classes: Array.isArray(row.allowed_shipping_classes) ? row.allowed_shipping_classes as ShippingPackagePreset["allowed_shipping_classes"] : [],
    active: row.active !== false,
    sort_order: Number(row.sort_order) || 0,
    created_at: typeof row.created_at === "string" ? row.created_at : undefined,
    updated_at: typeof row.updated_at === "string" ? row.updated_at : undefined
  };
}

export async function getShippingRuntimeConfig(options: { strict?: boolean } = {}): Promise<{
  packagePresets: ShippingPackagePreset[];
  settings: ShippingSettings;
}> {
  let supabase: ReturnType<typeof getSupabaseServiceClient>;
  try {
    supabase = getSupabaseServiceClient();
  } catch {
    if (options.strict) throw new Error("Shipping configuration is unavailable.");
    return {
      packagePresets: DEFAULT_PACKAGE_PRESETS,
      settings: DEFAULT_SHIPPING_SETTINGS
    };
  }

  const [{ data: presetRows, error: presetError }, { data: settingsRow, error: settingsError }] = await Promise.all([
    supabase.from("shipping_package_presets").select("*").eq("active", true).order("sort_order", { ascending: true }),
    supabase.from("shipping_settings").select("*").eq("id", "default").maybeSingle()
  ]);

  if (presetError) {
    throw new Error(`Could not load shipping package presets: ${presetError.message}`);
  }

  if (settingsError) {
    throw new Error(`Could not load shipping settings: ${settingsError.message}`);
  }
  if (options.strict && (!settingsRow || !presetRows?.length)) throw new Error("Shipping configuration is incomplete.");
  if (options.strict) validateMerchantShippingConfig(settingsRow!, presetRows!);

  return {
    packagePresets: (presetRows ?? []).map((row) => normalizePreset(row as Record<string, unknown>)),
    settings: settingsRow ? normalizeShippingSettings(settingsRow as Record<string, unknown>) : DEFAULT_SHIPPING_SETTINGS
  };
}

// The feed must not turn missing/malformed DB fields into default advertised rates.
export function validateMerchantShippingConfig(row: Record<string, unknown>, presets: Record<string, unknown>[]) {
  for (const key of ["economy_seed_mail_enabled", "flat_rate_fallback_enabled", "ground_advantage_enabled", "priority_mail_enabled", "priority_mail_express_enabled"]) {
    if (typeof row[key] !== "boolean") throw new Error("Shipping settings are incomplete.");
  }
  for (const key of ["economy_seed_mail_cents", "handling_fee_cents", "local_pickup_cents", "tracked_seed_fallback_cents", "cutting_small_plant_fallback_cents", "max_seed_packets_per_economy_envelope", "max_economy_envelope_weight_oz"]) {
    const value = row[key];
    if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) || Number(value) < 0) throw new Error("Shipping settings are invalid.");
    if (key.endsWith("_cents") && !Number.isSafeInteger(Number(value))) throw new Error("Shipping cents must be whole numbers.");
  }
  if (row.free_shipping_threshold_cents !== null && (row.free_shipping_threshold_cents === undefined || row.free_shipping_threshold_cents === "" || !Number.isSafeInteger(Number(row.free_shipping_threshold_cents)) || Number(row.free_shipping_threshold_cents) < 0)) throw new Error("Shipping threshold is invalid.");
  for (const preset of presets) {
    if (!preset.id || !Array.isArray(preset.allowed_shipping_classes) || !preset.allowed_shipping_classes.length) throw new Error("Shipping package is incomplete.");
    for (const key of ["length_in", "width_in", "height_in", "maximum_weight_oz", "empty_weight_oz"]) {
      const value = preset[key];
      if (value === null || value === undefined || !Number.isFinite(Number(value)) || Number(value) < (key === "empty_weight_oz" ? 0 : Number.MIN_VALUE)) throw new Error("Shipping package is invalid.");
    }
  }
}
