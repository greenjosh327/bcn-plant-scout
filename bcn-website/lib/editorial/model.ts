import type { FieldArticle } from "../articles";

export const articleCategories = [
  "Seed germination",
  "Cold stratification",
  "Seed collection and storage",
  "Native trees",
  "Native shrubs",
  "Native wildflowers",
  "Milkweed and pollinators",
  "Tree propagation",
  "Hardwood and softwood cuttings",
  "Greenhouse gardening",
  "Air-pruning containers",
  "Fruit and nut trees",
  "Wildlife habitat",
  "Native plant conservation",
  "Seasonal growing guides",
] as const;
export const adPlacements = [
  "after-introduction",
  "long-article",
  "after-content",
] as const;
export type Placement = (typeof adPlacements)[number];
export type AdConfig = {
  requested: boolean;
  publisherId: string;
  approval: "unknown" | "pending" | "ready-reported";
  consent: "not-configured" | "review-pending";
  placements: Record<
    Placement,
    { requested: boolean; desktop: boolean; mobile: boolean; unitId: string }
  >;
};
export type ArticleDraft = {
  title: string;
  slug: string;
  summary: string;
  body: string;
  image: string;
  imageAlt: string;
  author: string;
  publicationDate: string;
  updatedDate: string;
  category: string;
  tags: string[];
  sources: { label: string; url: string }[];
  relatedProductIds: string[];
  seoTitle: string;
  metaDescription: string;
  adEligibility: "excluded" | "review-requested";
  sourceSlug: string;
};
export type EditorialRecord = {
  stable_key: string;
  kind: "article" | "advertising";
  payload: ArticleDraft | AdConfig;
  status: "draft" | "archived";
  version: number;
  modified_at: string;
};
export type EditorialHistory = {
  id: number;
  record_key: string;
  version: number;
  action: string;
  reason: string;
  at: string;
  previous: EditorialRecord | null;
  current: EditorialRecord;
};
export type CatalogRelationship = {
  id: string;
  slug: string;
  name: string;
  category: string;
  available: number;
  price: number | null;
  verifiedAt: string;
  source: string;
  image?: string;
};
export const configKey = "advertising:shop";
export function defaultAds(): AdConfig {
  return {
    requested: false,
    publisherId: "",
    approval: "unknown",
    consent: "not-configured",
    placements: Object.fromEntries(
      adPlacements.map((p) => [
        p,
        { requested: false, desktop: true, mobile: true, unitId: "" },
      ]),
    ) as AdConfig["placements"],
  };
}
const text = (v: unknown, max: number) =>
  typeof v === "string" && v.length <= max;
export function safeUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
function validImage(v: string) {
  return (
    v === "" ||
    (/^\/images\/[a-zA-Z0-9/_\-.]+$/.test(v) && !v.includes("..")) ||
    (safeUrl(v) &&
      new URL(v).hostname === "hjcskfmssgpdgrhhqzvk.supabase.co" &&
      new URL(v).pathname.startsWith(
        "/storage/v1/object/public/product-images/",
      ))
  );
}
function validDate(v: string) {
  return (
    v === "" ||
    (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
      new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v)
  );
}
export function parseArticle(v: unknown): ArticleDraft | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const a = v as ArticleDraft;
  try {
    if (
      !text(a.title, 180) ||
      a.title.trim().length < 3 ||
      !text(a.slug, 180) ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug) ||
      !text(a.summary, 1000) ||
      !text(a.body, 120000) ||
      !a.body.trim() ||
      !text(a.image, 3000) ||
      !validImage(a.image) ||
      !text(a.imageAlt, 300) ||
      (a.image && !a.imageAlt.trim()) ||
      !text(a.author, 160) ||
      !text(a.publicationDate, 10) ||
      !validDate(a.publicationDate) ||
      !text(a.updatedDate, 10) ||
      !validDate(a.updatedDate) ||
      !articleCategories.includes(
        a.category as (typeof articleCategories)[number],
      ) ||
      !Array.isArray(a.tags) ||
      a.tags.length > 20 ||
      a.tags.some((t) => !text(t, 80)) ||
      !Array.isArray(a.sources) ||
      a.sources.length > 30 ||
      a.sources.some(
        (s) =>
          !s ||
          !text(s.label, 200) ||
          !s.label.trim() ||
          !text(s.url, 2000) ||
          !safeUrl(s.url),
      ) ||
      !Array.isArray(a.relatedProductIds) ||
      a.relatedProductIds.length > 12 ||
      a.relatedProductIds.some((id) => !text(id, 160) || !id.trim()) ||
      !text(a.seoTitle, 70) ||
      !text(a.metaDescription, 180) ||
      !["excluded", "review-requested"].includes(a.adEligibility) ||
      !text(a.sourceSlug, 180)
    )
      return null;
    return Object.fromEntries(
      [
        "title",
        "slug",
        "summary",
        "body",
        "image",
        "imageAlt",
        "author",
        "publicationDate",
        "updatedDate",
        "category",
        "tags",
        "sources",
        "relatedProductIds",
        "seoTitle",
        "metaDescription",
        "adEligibility",
        "sourceSlug",
      ].map((k) => [k, a[k as keyof ArticleDraft]]),
    ) as ArticleDraft;
  } catch {
    return null;
  }
}
export function parseAds(v: unknown): AdConfig | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const c = v as AdConfig;
  if (
    typeof c.requested !== "boolean" ||
    !text(c.publisherId, 23) ||
    !/^$|^ca-pub-\d{16}$/.test(c.publisherId) ||
    !["unknown", "pending", "ready-reported"].includes(c.approval) ||
    !["not-configured", "review-pending"].includes(c.consent) ||
    !c.placements ||
    Object.keys(c.placements).length !== 3
  )
    return null;
  for (const p of adPlacements) {
    const s = c.placements[p];
    if (
      !s ||
      typeof s.requested !== "boolean" ||
      typeof s.desktop !== "boolean" ||
      typeof s.mobile !== "boolean" ||
      !text(s.unitId, 20) ||
      !/^$|^\d{1,20}$/.test(s.unitId)
    )
      return null;
  }
  return {
    requested: c.requested,
    publisherId: c.publisherId,
    approval: c.approval,
    consent: c.consent,
    placements: Object.fromEntries(
      adPlacements.map((p) => [p, { ...c.placements[p] }]),
    ) as AdConfig["placements"],
  };
}
export function blankArticle(): ArticleDraft {
  return {
    title: "",
    slug: "",
    summary: "",
    body: "",
    image: "",
    imageAlt: "",
    author: "",
    publicationDate: "",
    updatedDate: "",
    category: articleCategories[0],
    tags: [],
    sources: [],
    relatedProductIds: [],
    seoTitle: "",
    metaDescription: "",
    adEligibility: "excluded",
    sourceSlug: "",
  };
}
export function retainedDraft(a: FieldArticle): ArticleDraft {
  return {
    ...blankArticle(),
    title: a.title,
    slug: a.slug,
    summary: a.description,
    body: a.sections
      .map((s) =>
        [
          s.title,
          ...s.body,
          ...(s.bullets ?? []).map((b) => "• " + b),
          ...(s.examples ?? []).map((e) => e.label + ": " + e.value),
          ...(s.links ?? []).map((l) => l.label + " — " + l.href),
        ].join("\n\n"),
      )
      .join("\n\n"),
    image: a.heroImage,
    imageAlt: a.heroAlt,
    publicationDate: a.publishedAt,
    updatedDate: a.updatedAt,
    tags: a.tags,
    seoTitle: a.title.slice(0, 70),
    metaDescription: a.description.slice(0, 180),
    sourceSlug: a.slug,
    sources: a.sections
      .flatMap((s) =>
        (s.links ?? [])
          .filter((l) => safeUrl(l.href))
          .map((l) => ({ label: l.label, url: l.href })),
      )
      .slice(0, 30),
  };
}
export function placementEligibility(
  placement: string,
  path: string,
  article: ArticleDraft,
  device: "desktop" | "mobile",
  config: AdConfig,
  consentGranted = false,
) {
  const reasons: string[] = [];
  if (
    !adPlacements.includes(placement as Placement) ||
    !/^\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    path !== `/articles/${article.slug}`
  )
    reasons.push("Excluded route");
  if (article.adEligibility !== "review-requested")
    reasons.push("Article excluded");
  const words = article.body.trim().split(/\s+/).length;
  if (words < 400) reasons.push("Short article");
  if (placement === "long-article" && words < 1200)
    reasons.push("Long article threshold not met");
  if (
    !config.requested ||
    !config.placements[placement as Placement]?.requested
  )
    reasons.push("Not requested");
  if (!config.placements[placement as Placement]?.[device])
    reasons.push("Device excluded");
  if (!consentGranted) reasons.push("Consent not granted");
  return {
    effective: false as const,
    reasons: ["Release locked — no advertising transport", ...reasons],
  };
}
export function editorialBackendAllowed(
  url: string | undefined,
  mode: string | undefined,
) {
  if (mode !== "local" || !url) return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(u.hostname) &&
      u.port === "57721"
    );
  } catch {
    return false;
  }
}
export type ShopScenario = {
  views: number;
  eligiblePercent: number;
  rpm: number;
  clickPercent: number;
  conversionPercent: number;
  averageOrder: number;
  profitPerOrder: number;
};
export const scenarioBaseline: ShopScenario = {
  views: 10000,
  eligiblePercent: 60,
  rpm: 8,
  clickPercent: 5,
  conversionPercent: 2,
  averageOrder: 30,
  profitPerOrder: 12,
};
export function shopProjection(v: ShopScenario) {
  if (
    Object.values(v).some((n) => !Number.isFinite(n) || n < 0 || n > 1e12) ||
    [v.eligiblePercent, v.clickPercent, v.conversionPercent].some(
      (n) => n > 100,
    )
  )
    return null;
  const eligible = (v.views * v.eligiblePercent) / 100,
    monthlyAds = (eligible * v.rpm) / 1000,
    clicks = (v.views * v.clickPercent) / 100,
    orders = (clicks * v.conversionPercent) / 100;
  return {
    eligible,
    monthlyAds,
    annualAds: monthlyAds * 12,
    clicks,
    orders,
    productRevenue: orders * v.averageOrder,
    productGrossProfit: orders * v.profitPerOrder,
    combined: monthlyAds + orders * v.profitPerOrder,
  };
}
export function relatedProducts(ids: string[], catalog: CatalogRelationship[]) {
  return ids.map((id) => {
    const p = catalog.find((p) => p.id === id);
    return p
      ? {
          ...p,
          state:
            p.available > 0 ? ("available" as const) : ("unavailable" as const),
        }
      : { id, state: "unknown" as const };
  });
}
