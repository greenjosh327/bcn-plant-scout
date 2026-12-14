import type { Profile } from "../lib/shipping/seed-v2";
import type { ShippingCartItem } from "../lib/shipping/types";

// Synthetic approvals are injectable in tests only. These are not USPS measurements.
const packets = ["milk", "aster", "persimmon", "ginkgo", "buckeye"].map(
  (id) => {
    const medium = !["milk", "aster"].includes(id);
    return {
      id,
      variant: "",
      depth: medium ? 0.08 : 0.03,
      weightOz: medium ? 0.5 : 0.15,
      economy: true,
    };
  },
);
export const letter: Profile = {
  code: "A",
  evidence: "fixture",
  approved: true,
  minimum: 1,
  capacity: 5,
  flatCapacity: 5,
  length: 6.5,
  width: 3.625,
  tare: 0.3,
  thickness: 0.25,
  limit: 3.5,
  flexible: true,
  uniform: true,
  mailClass: "letter",
  packets,
};
export const flat: Profile = {
  ...letter,
  code: "B",
  minimum: 4,
  capacity: 12,
  flatCapacity: 12,
  length: 9,
  width: 7,
  tare: 0.6,
  thickness: 0.75,
  limit: 13,
  mailClass: "flat",
};
// Independent mock parcel for testing a successful Shippo quote. Its synthetic
// outer dimensions and tare do not describe either founder envelope.
export const parcel: Profile = {
  code: "B",
  evidence: "fixture",
  approved: true,
  minimum: 1,
  capacity: 12,
  flatCapacity: 12,
  length: 9,
  width: 7,
  thickness: 1,
  tare: 1,
  limit: 16,
  mailClass: "parcel",
  packets,
};
export const fixtures = [letter, flat, parcel];

export function seed(productId: string, quantity = 1): ShippingCartItem {
  const names: Record<string, string> = {
    milk: "Common Milkweed 25",
    aster: "Aster 25",
    persimmon: "American Persimmon 100",
    ginkgo: "Ginkgo",
    buckeye: "Bottlebrush Buckeye",
  };
  return {
    productId,
    name: names[productId],
    quantity,
    shippingEnabled: true,
    shippingClass: "seed_envelope",
    packedWeightOz: null,
    packedLengthIn: null,
    packedWidthIn: null,
    packedHeightIn: null,
    shipsAlone: false,
    expeditedRequired: false,
    allowGroundAdvantage: true,
    freeShippingEligible: false,
    shippingSurchargeCents: 0,
    localPickupEnabled: false,
    maxQuantityPerPackage: 1,
    preferredPackageId: "",
  };
}
