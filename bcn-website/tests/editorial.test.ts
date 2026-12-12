import assert from "node:assert/strict";
import test from "node:test";
import { articles } from "../lib/articles";
import {
  adPlacements,
  articleCategories,
  blankArticle,
  defaultAds,
  editorialBackendAllowed,
  parseAds,
  parseArticle,
  placementEligibility,
  relatedProducts,
  retainedDraft,
  scenarioBaseline,
  shopProjection,
} from "../lib/editorial/model";
test("retained article copies preserve identifiers/text and default to advertising excluded", () => {
  for (const source of articles) {
    const copy = retainedDraft(source);
    assert.equal(copy.sourceSlug, source.slug);
    assert.equal(copy.adEligibility, "excluded");
    assert.ok(copy.body.includes(source.sections[0].body[0]));
    assert.ok(parseArticle(copy));
  }
  assert.equal(new Set(articleCategories).size, 15);
});
test("private article validation rejects unsafe links, images and invalid dates", () => {
  const a = retainedDraft(articles[0]);
  for (const patch of [
    { slug: "../checkout" },
    { sources: [{ label: "bad", url: "javascript:alert(1)" }] },
    { image: "https://tracker.example/image.jpg" },
    { publicationDate: "2026-02-30" },
    { metaDescription: "x".repeat(181) },
  ])
    assert.equal(parseArticle({ ...a, ...patch }), null);
  assert.equal(parseArticle(blankArticle()), null);
});
test("requested advertising never becomes effective, including without consent", () => {
  const a = {
      ...retainedDraft(articles[0]),
      adEligibility: "review-requested" as const,
      body: "word ".repeat(1300),
    },
    config = defaultAds();
  config.requested = true;
  for (const p of adPlacements) config.placements[p].requested = true;
  assert.ok(parseAds(config));
  for (const p of adPlacements) {
    const state = placementEligibility(
      p,
      "/articles/" + a.slug,
      a,
      "desktop",
      config,
      true,
    );
    assert.equal(state.effective, false);
    assert.deepEqual(state.reasons, [
      "Release locked — no advertising transport",
    ]);
    assert.ok(
      placementEligibility(
        p,
        "/articles/" + a.slug,
        a,
        "desktop",
        config,
        false,
      ).reasons.includes("Consent not granted"),
    );
  }
});
for (const route of [
  "/",
  "/shop",
  "/shop/product/example",
  "/cart",
  "/checkout",
  "/payment",
  "/order-confirmation",
  "/account",
  "/orders",
  "/admin",
  "/inventory",
  "/plant-scout",
  "/plant-scout-challenge",
  "/privacy-policy",
  "/articles",
  "/404",
])
  test("commerce and non-article route excluded: " + route, () => {
    const a = retainedDraft(articles[0]);
    for (const p of adPlacements)
      assert.ok(
        placementEligibility(
          p,
          route,
          a,
          "mobile",
          defaultAds(),
        ).reasons.includes("Excluded route"),
      );
  });
test("short articles, article opt-outs and device choices are honored", () => {
  const a = retainedDraft(articles[0]),
    c = defaultAds();
  c.placements["after-introduction"].mobile = false;
  const state = placementEligibility(
    "after-introduction",
    "/articles/" + a.slug,
    { ...a, body: "Short example" },
    "mobile",
    c,
  );
  for (const reason of ["Article excluded", "Short article", "Device excluded"])
    assert.ok(state.reasons.includes(reason));
  assert.ok(
    placementEligibility(
      "long-article",
      "/articles/" + a.slug,
      { ...a, body: "word ".repeat(500) },
      "desktop",
      c,
    ).reasons.includes("Long article threshold not met"),
  );
});
test("shared production and Academy backends cannot enable new editorial API", () => {
  for (const u of [
    "https://hjcskfmssgpdgrhhqzvk.supabase.co",
    "https://lutxtqykywqswtddidxj.supabase.co",
    "http://127.0.0.1:57521",
  ])
    assert.equal(editorialBackendAllowed(u, "local"), false);
  assert.equal(
    editorialBackendAllowed("http://127.0.0.1:57721", "local"),
    true,
  );
  assert.equal(
    editorialBackendAllowed("http://127.0.0.1:57721", undefined),
    false,
  );
});
test("publisher and unit fields cannot be interpreted as arbitrary transport", () => {
  const c = defaultAds();
  assert.equal(parseAds({ ...c, publisherId: "<script>" }), null);
  c.placements["after-content"].unitId = "https://bad";
  assert.equal(parseAds(c), null);
});
test("planning keeps advertising and article-assisted product economics separate", () => {
  assert.deepEqual(shopProjection(scenarioBaseline), {
    eligible: 6000,
    monthlyAds: 48,
    annualAds: 576,
    clicks: 500,
    orders: 10,
    productRevenue: 300,
    productGrossProfit: 120,
    combined: 168,
  });
  const r = shopProjection({
    ...scenarioBaseline,
    views: 50000,
    eligiblePercent: 80,
    rpm: 10,
    clickPercent: 4,
    conversionPercent: 3,
    averageOrder: 40,
    profitPerOrder: 15,
  });
  assert.deepEqual(r, {
    eligible: 40000,
    monthlyAds: 400,
    annualAds: 4800,
    clicks: 2000,
    orders: 60,
    productRevenue: 2400,
    productGrossProfit: 900,
    combined: 1300,
  });
});
test("planning rejects invalid inputs and retains meaningful zeroes", () => {
  for (const patch of [
    { views: NaN },
    { rpm: -1 },
    { clickPercent: 101 },
    { conversionPercent: Infinity },
    { eligiblePercent: 101 },
  ])
    assert.equal(shopProjection({ ...scenarioBaseline, ...patch }), null);
  assert.equal(shopProjection({ ...scenarioBaseline, views: 0 })?.combined, 0);
  assert.equal(
    shopProjection({ ...scenarioBaseline, eligiblePercent: 0 })?.productRevenue,
    300,
  );
});
test("related products never invent unavailable records, stock or prices", () => {
  const rows = relatedProducts(
    ["known", "empty", "missing"],
    [
      {
        id: "known",
        slug: "known",
        name: "Verified catalog record",
        category: "Seeds",
        available: 2,
        price: 5,
        verifiedAt: "2026-12-12",
        source: "test public projection",
      },
      {
        id: "empty",
        slug: "empty",
        name: "Unavailable catalog record",
        category: "Plants",
        available: 0,
        price: 10,
        verifiedAt: "2026-12-12",
        source: "test public projection",
      },
    ],
  );
  assert.deepEqual(
    rows.map((r) => r.state),
    ["available", "unavailable", "unknown"],
  );
  assert.equal("price" in rows[2], false);
});
