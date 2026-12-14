import type {
  ShippingCartItem,
  BuiltShippingPackage,
  PackagePlanResult,
  ShippingQuoteOption,
} from "./types";

// Founder-approved standard seed packets. New or bulky variants stay on the
// existing tracked quote path until their fit has been reviewed.
const standardVariants: Record<string, string[]> = {
  "prod_0b70691c-58ab-45d0-b392-87f19b0433bf": [
    "var_3060e8a7-268c-4d05-bcb6-313c555d026c",
    "var_87e9bfc8-a39b-4276-9e23-02e13a41f985",
  ],
  "prod_373a4d3c-96b8-493b-a1b1-edf62ada5fb5": [
    "var_ae62f62b-72d0-4d63-ad14-6c91f9b22c99",
  ],
  "prod_524e7b06-d18c-4fe7-a74e-96c7a0e1bd4a": [
    "var_aa97882f-e8d8-4f85-8e53-800f43178f1b",
    "var_fb3e631d-0b11-4f61-9597-c3b14964e074",
  ],
  "prod_6365ffae-5dda-4d0c-84e6-90b20469d2b1": [
    "var_56339130-94c4-490a-8fa7-7e0637b2572f",
    "var_742aa3e4-6784-4fc5-83d1-de70452f4c1a",
  ],
  "prod_american-cranberrybush-seeds": [
    "prod_american-cranberrybush-seeds_variant_1",
    "prod_american-cranberrybush-seeds_variant_2",
  ],
  "prod_american-persimmon-seeds": ["var_persimmon_100", "var_persimmon_25"],
  "prod_bb82b070-4894-4f5e-b332-660b47584560": [
    "var_4c6a8998-4da5-4e9a-96c9-2408e75d3a48",
    "var_62e08f6a-ba80-4a86-8034-fc9ee2867493",
  ],
  "prod_black-gum-tupelo-bareroot": [
    "prod_black-gum-tupelo-bareroot_variant_1",
    "prod_black-gum-tupelo-bareroot_variant_2",
  ],
  "prod_c747934f-4a0c-4850-a205-e90a8c1f0dc5": [
    "var_7eeb5bb1-9b86-41b3-9c49-2128c08a4070",
    "var_e0bbf738-ebb2-43eb-9c2f-cda9976a8402",
  ],
  "prod_catalpa-speciosa-seeds": [
    "var_9ac9d513-c183-4b76-a1b2-406c17de5bd4",
    "var_a5cd5309-74ca-4aa7-a873-6724c2a75bcc",
  ],
  "prod_common-milkweed-seeds": [
    "var_common-milkweed-100-2026",
    "var_common-milkweed-25-2026",
  ],
  "prod_honey-locust-seeds-fast-growing-tree-deer-food-wildlife-permaculture": [
    "prod_honey-locust-seeds-fast-growing-tree-deer-food-wildlife-permaculture_variant_1",
    "prod_honey-locust-seeds-fast-growing-tree-deer-food-wildlife-permaculture_variant_2",
  ],
  "prod_maypop-seeds": [
    "var_06fb7179-b69d-435e-8a40-f72ea67977d4",
    "var_a5eb5844-f6b2-4c1c-9ea4-638de9d0fe83",
  ],
  "prod_prairifire-crabapple-seeds": [
    "prod_prairifire-crabapple-seeds_variant_1",
    "prod_prairifire-crabapple-seeds_variant_2",
  ],
  "prod_staghorn-sumac-seeds": [
    "prod_staghorn-sumac-seeds_variant_1",
    "prod_staghorn-sumac-seeds_variant_2",
  ],
  "prod_swamp-milkweed-seeds": [
    "var_swamp-milkweed-seeds-100-2026",
    "var_swamp-milkweed-seeds-25-2026",
  ],
  "prod_virginia-creeper-seeds": [
    "var_6952c0b6-e143-47d8-aff3-f87405c54ac5",
    "var_d914580f-5836-4e9d-b63a-f7f7562e5827",
  ],
  "prod_washington-hawthorn-seeds": [
    "var_38140550-35e6-410c-977c-2afcc7a3ecd3",
    "var_c1a1e906-a39d-45f1-88cd-c71b40387593",
  ],
};

export function standardSeedPlan(
  items: ShippingCartItem[],
): PackagePlanResult | undefined {
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  if (
    !count ||
    count > 10 ||
    !items.every(
      (i) =>
        i.shippingEnabled &&
        i.shippingClass === "seed_envelope" &&
        !i.shipsAlone &&
        i.allowGroundAdvantage &&
        !i.expeditedRequired &&
        Number.isSafeInteger(i.quantity) &&
        i.quantity > 0 &&
        standardVariants[i.productId]?.includes(i.variantKey ?? "") &&
        !/ginkgo|gingko|bottle[ -]?brush[ -]?buckeye|aesculus parviflora/i.test(
          i.name + " " + (i.scientificName ?? ""),
        ),
    )
  )
    return undefined;

  // Whole-load limits include packaging. They are neither individual SKU
  // weights nor a scale reading. Admin must weigh the box for postage.
  const box: BuiltShippingPackage = {
    packageIndex: 1,
    packageKey: "packet",
    packagePresetId: null,
    packagePresetCode: "seed_v2_C",
    lengthIn: 10,
    widthIn: 6,
    heightIn: 2,
    weightOz: 16,
    shipsAlone: false,
    containsTree: false,
    items: items.map(({ productId, variantKey, name, quantity }) => ({
      productId,
      variantKey,
      name,
      quantity,
      shippingClass: "seed_envelope",
    })),
    shippingClasses: ["seed_envelope"],
    seedV2: { inputs: items, flat: true, economy: false, weightLimit: true },
  };
  box.economyPackage = {
    ...box,
    packagePresetCode: "seed_v2_B",
    lengthIn: 9,
    widthIn: 7,
    heightIn: 0.5,
    weightOz: 5,
    seedV2: { inputs: items, flat: true, economy: true, weightLimit: true },
  };
  return {
    packages: [box],
    errors: [],
    ignoredDigitalItems: [],
    pickupOnlyItems: [],
  };
}

export type Profile = {
  code: "A" | "B" | "C";
  // Only physically verified profiles may enter via the runtime loader.
  evidence: "verified" | "fixture";
  minimum?: number;
  capacity: number;
  flatCapacity: number;
  length: number;
  width: number;
  thickness: number;
  tare: number;
  limit: number;
  approved: boolean;
  flexible?: boolean;
  uniform?: boolean;
  mailClass?: "letter" | "flat" | "parcel";
  // Gross scale reading for one exact recipe, already including tare.
  // Never interpolate a packet weight or reuse it for another quantity.
  measuredOz?: number;
  // Physical tests approve each variant for this profile and its stacking allowance.
  packets: Array<{
    id: string;
    variant: string;
    depth: number;
    weightOz?: number;
    economy: boolean;
    count?: number;
  }>;
};

export function profiles(): Profile[] {
  try {
    const value = JSON.parse(process.env.BCN_SEED_PROFILES || "[]");
    return Array.isArray(value)
      ? value.filter((p) => p?.approved === true && p.evidence === "verified")
      : [];
  } catch {
    return [];
  }
}

const positive = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n > 0;

function mailable(p: Profile, oz: number) {
  if (p.flexible !== true || p.uniform !== true || p.code === "C") return false;
  const { length: l, width: w, thickness: h } = p;
  if (p.mailClass === "letter")
    return (
      l >= 5 &&
      l <= 11.5 &&
      w >= 3.5 &&
      w <= 6.125 &&
      h >= (l > 6 || w > 4.25 ? 0.009 : 0.007) &&
      h <= 0.25 &&
      oz <= 3.5 &&
      l / w >= 1.3 &&
      l / w <= 2.5
    );
  return (
    p.mailClass === "flat" &&
    h >= 0.009 &&
    (l > 11.5 || w > 6.125 || h > 0.25) &&
    l <= 15 &&
    w <= 12 &&
    h <= 0.75 &&
    oz <= 13
  );
}

export function planSeeds(
  items: ShippingCartItem[],
  approved: Profile[],
): PackagePlanResult {
  let economyPackage: BuiltShippingPackage | undefined;
  let tracked: BuiltShippingPackage | undefined;
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const candidates = approved
    .filter(
      (p) =>
        p &&
        p.approved === true &&
        ["A", "B", "C"].includes(p.code) &&
        [p.length, p.width, p.thickness, p.tare, p.limit, p.capacity].every(
          positive,
        ) &&
        Number.isSafeInteger(p.capacity) &&
        Number.isSafeInteger(p.flatCapacity) &&
        p.flatCapacity >= 0 &&
        p.flatCapacity <= p.capacity &&
        (p.code !== "C" || p.mailClass === "parcel") &&
        Number.isSafeInteger(p.minimum ?? 1) &&
        (p.minimum ?? 1) >= 1 &&
        count >= (p.minimum ?? 1) &&
        count <= p.capacity &&
        count > 0 &&
        p.width >= p.thickness &&
        p.length >= p.width &&
        (p.code !== "B" || (p.length === 9 && p.width === 7)) &&
        Array.isArray(p.packets),
    )
    .sort(
      (a, b) =>
        a.code.localeCompare(b.code) ||
        a.length * a.width * a.thickness - b.length * b.width * b.thickness,
    );
  for (const p of candidates) {
    const exact = p.measuredOz !== undefined;
    if (
      (p.code === "C" && !exact) ||
      (exact &&
        (!positive(p.measuredOz) ||
          p.measuredOz! <= p.tare ||
          p.measuredOz! > p.limit ||
          p.packets.length !== items.length))
    )
      continue;
    let weight = p.tare,
      depth = 0,
      economy = true;
    const used = new Set<Profile["packets"][number]>();
    const fits = items.every((i) => {
      const slot = p.packets.find(
        (s) => s?.id === i.productId && s.variant === (i.variantKey ?? ""),
      );
      const oz =
        slot?.weightOz === undefined ? i.packedWeightOz : slot.weightOz;
      if (
        !slot ||
        !positive(slot.depth) ||
        (!(exact && oz == null) && !positive(oz)) ||
        !i.shippingEnabled ||
        !Number.isSafeInteger(i.quantity) ||
        i.quantity < 1 ||
        (i.shipsAlone && count > 1) ||
        !["seed_package", "seed_envelope"].includes(i.shippingClass) ||
        (exact && slot.count !== i.quantity)
      )
        return false;
      if (used.has(slot)) return false;
      used.add(slot);
      if (oz != null) weight += oz * i.quantity;
      depth += slot.depth * i.quantity;
      economy &&=
        slot.economy === true &&
        !i.expeditedRequired &&
        !/ginkgo|gingko|bottle[ -]?brush[ -]?buckeye|aesculus parviflora/i.test(
          i.name + " " + (i.scientificName ?? ""),
        );
      return true;
    });
    // Normalize floating-point summation noise at measured boundaries.
    weight = Number(weight.toPrecision(14));
    depth = Number(depth.toPrecision(14));
    if (!fits || depth > p.thickness || weight > p.limit) continue;
    if (exact) {
      // Reject conflicts with known contents. Unknown individual weights are
      // unnecessary when the entire physically tested recipe was weighed.
      if (p.measuredOz! < weight) continue;
      weight = p.measuredOz!;
    }
    const flat =
      Number.isSafeInteger(p.flatCapacity) && count <= p.flatCapacity;
    const pkg: BuiltShippingPackage = {
      packageIndex: 1,
      packageKey: "packet",
      packagePresetId: null,
      packagePresetCode: "seed_v2_" + p.code,
      lengthIn: p.length,
      widthIn: p.width,
      heightIn: p.thickness,
      weightOz: weight,
      shipsAlone: items.some((i) => i.shipsAlone),
      containsTree: false,
      items: items.map(
        ({ productId, variantKey, name, quantity, shippingClass }) => ({
          productId,
          variantKey,
          name,
          quantity,
          shippingClass: shippingClass || "seed_package",
        }),
      ),
      shippingClasses: [
        ...new Set(
          items.map((i) => i.shippingClass || ("seed_package" as const)),
        ),
      ],
      seedV2: {
        flat,
        economy: flat && economy && mailable(p, weight),
        inputs: items,
      },
    };
    if (pkg.seedV2?.economy && !economyPackage) economyPackage = pkg;
    if (
      !tracked &&
      // BCN uses a 4 x 6 label. A flat that happens to be thick enough
      // cannot be treated as a parcel without separate parcel approval.
      p.mailClass === "parcel" &&
      p.length >= 6 &&
      p.width >= 4 &&
      p.thickness > 0.25 &&
      weight >= 0.1 &&
      weight <= 1120 &&
      p.length + 2 * (p.width + p.thickness) <= 130
    )
      tracked = pkg;
  }
  if (tracked) {
    if (economyPackage && tracked !== economyPackage)
      tracked.economyPackage = economyPackage;
    return {
      packages: [tracked],
      errors: [],
      ignoredDigitalItems: [],
      pickupOnlyItems: [],
    };
  }
  return {
    packages: [],
    errors: [
      "Manual shipping review required. No approved package fits these seeds and weights.",
    ],
    ignoredDigitalItems: [],
    pickupOnlyItems: [],
  };
}

export function seedOptions(
  pkg: BuiltShippingPackage,
  tracked?: ShippingQuoteOption,
  economy?: ShippingQuoteOption,
) {
  const cost = tracked?.amountCents;
  if (
    !tracked ||
    !cost ||
    !Number.isSafeInteger(cost) ||
    cost < 1 ||
    !tracked.shippoRateIds?.[0]
  )
    return [];
  const actual = !pkg.seedV2?.flat || cost > 800;
  const options: ShippingQuoteOption[] = [
    {
      ...tracked,
      postageCents: cost,
      amountCents: actual ? cost : 699,
      displayName:
        "Tracked Seed Shipping - USPS Ground Advantage" +
        (actual
          ? pkg.seedV2?.weightLimit
            ? " (1 lb box rate)"
            : " (actual rate)"
          : ""),
    },
  ];
  if (economy && (pkg.economyPackage ?? pkg).seedV2?.economy)
    options.push({
      ...economy,
      amountCents: 299,
      displayName: "Economy Seed Shipping - USPS First-Class Mail (untracked)",
    });
  return options;
}
