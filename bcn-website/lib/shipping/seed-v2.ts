import type {
  ShippingCartItem,
  BuiltShippingPackage,
  PackagePlanResult,
  ShippingQuoteOption,
} from "./types";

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
        (actual ? " (actual rate)" : ""),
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
