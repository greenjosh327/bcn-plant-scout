// Normal Auth and HTTP API verification. Refuses every target except this disposable loopback stack.
import fs from "node:fs";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { defaultAds, retainedDraft } from "../lib/editorial/model";
import { articles } from "../lib/articles";
(async () => {
  const s = JSON.parse(
    fs
      .readFileSync("artifacts/prompt07/local-status.private.json", "utf8")
      .replace(/^\uFEFF/, ""),
  );
  if (
    s.API_URL !== "http://127.0.0.1:57721" ||
    !fs
      .readFileSync("artifacts/prompt07-local/supabase/config.toml", "utf8")
      .includes("bcn-shop-prompt07")
  )
    throw Error("Not the disposable local Shop target");
  const owner = createClient(s.API_URL, s.PUBLISHABLE_KEY || s.ANON_KEY, {
      auth: { persistSession: false },
    }),
    student = createClient(s.API_URL, s.PUBLISHABLE_KEY || s.ANON_KEY, {
      auth: { persistSession: false },
    }),
    checks: string[] = [];
  function check(ok: unknown, label: string) {
    assert.ok(ok, label);
    checks.push(label);
  }
  const a = await owner.auth.signInWithPassword({
      email: "owner.prompt07@example.test",
      password: "FictionalPrompt07_LocalOnly_2026!",
    }),
    b = await student.auth.signInWithPassword({
      email: "student.prompt07@example.test",
      password: "FictionalPrompt07_LocalOnly_2026!",
    });
  check(!a.error && !!a.data.session, "normal local owner sign-in");
  check(!b.error && !!b.data.session, "normal local ordinary sign-in");
  const token = a.data.session!.access_token;
  async function request(body?: unknown, access = token) {
    const response = await fetch("http://127.0.0.1:3097/api/admin/editorial", {
      method: body ? "POST" : "GET",
      headers: {
        ...(access ? { Authorization: "Bearer " + access } : {}),
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: response.status, data: await response.json() };
  }
  check(
    (await request(undefined, "")).status === 401,
    "anonymous HTTP read denied",
  );
  check(
    (await request(undefined, b.data.session!.access_token)).status === 403,
    "ordinary HTTP read denied",
  );
  let read = await request();
  check(read.status === 200, "normal admin can read private workspace");
  check(
    read.data.retained.length === articles.length,
    "retained public article inventory preserved",
  );
  check(
    read.data.catalog.length === 27,
    "all27active public snapshot products available",
  );
  check(
    read.data.effectiveAdvertising === false &&
      read.data.publicPublication === false,
    "release locks reported accurately",
  );
  const draft = {
    ...retainedDraft(articles[0]),
    title: "[FICTIONAL TEST] Prompt07 article layout",
    slug: "fictional-prompt07-layout",
    sourceSlug: "",
    body: Array.from(
      { length: 32 },
      (_, i) =>
        `Fictional layout paragraph ${i + 1}. This private software fixture checks reading space, source labels, navigation and the separation of educational text from product links. It contains no growing recommendation, customer testimonial or account information. Original public articles remain unchanged during this reversible test.`,
    ).join("\n\n"),
    adEligibility: "review-requested" as const,
    relatedProductIds: [
      read.data.catalog.find((p: { name: string }) =>
        p.name.includes("Milkweed"),
      ).id,
    ],
  };
  const key = "article:fictional-prompt07-layout";
  let record = read.data.records.find(
    (r: { stable_key: string }) => r.stable_key === key,
  );
  if (record?.status === "archived") {
    const restored = await request({
      key,
      kind: "article",
      action: "restore",
      version: record.version,
      reason: "Fictional local browser fixture restoration",
      confirm: true,
    });
    check(restored.status === 200, "prior fictional fixture restored");
    record = restored.data.record;
  }
  let version = record?.version ?? 0;
  const base = () => ({
    key,
    kind: "article",
    action: "save",
    version,
    payload: draft,
    reason: "Fictional local article verification only",
    confirm: true,
  });
  check(
    (await request({ ...base(), confirm: false })).status === 400,
    "private save requires confirmation",
  );
  check(
    (
      await request({
        ...base(),
        payload: { ...draft, relatedProductIds: ["not-a-real-product"] },
      })
    ).status === 400,
    "unverified product ID rejected",
  );
  let saved = await request(base());
  check(saved.status === 200, "save private fictional draft");
  version = saved.data.record.version;
  read = await request();
  check(
    read.data.records.find((r: { stable_key: string }) => r.stable_key === key)
      .version === version,
    "private revision persists after independent read",
  );
  check(
    read.data.history.some((h: { record_key: string }) => h.record_key === key),
    "creation audit retained",
  );
  saved = await request({
    ...base(),
    payload: { ...draft, summary: "Changed private summary" },
  });
  check(saved.status === 200, "save second working revision");
  version = saved.data.record.version;
  check(
    (await request({ ...base(), version: version - 1 })).status === 409,
    "stale HTTP revision rejected",
  );
  saved = await request({ ...base(), action: "archive" });
  check(saved.status === 200, "archive fictional draft");
  version = saved.data.record.version;
  check(
    (await request(base())).status === 409,
    "archived draft editing denied",
  );
  saved = await request({ ...base(), action: "restore" });
  check(saved.status === 200, "restore fictional draft");
  version = saved.data.record.version;
  saved = await request(base());
  check(saved.status === 200, "historical payload restored as new revision");
  version = saved.data.record.version;
  check(
    (await request({ ...base(), action: "publish" })).status === 400,
    "public publication operation absent",
  );
  let config = read.data.records.find(
      (r: { stable_key: string }) => r.stable_key === "advertising:shop",
    ),
    configVersion = config?.version ?? 0;
  const ads = defaultAds();
  ads.requested = true;
  ads.placements["after-introduction"].requested = true;
  ads.placements["after-content"].mobile = false;
  let c = await request({
    key: "advertising:shop",
    kind: "advertising",
    action: "save",
    version: configVersion,
    payload: ads,
    reason: "Fictional local requested settings verification",
    confirm: true,
  });
  check(c.status === 200, "save requested ad and device configuration");
  configVersion = c.data.record.version;
  read = await request();
  config = read.data.records.find(
    (r: { stable_key: string }) => r.stable_key === "advertising:shop",
  );
  check(
    config.payload.requested &&
      config.payload.placements["after-content"].mobile === false,
    "global and placement/device settings persist",
  );
  check(
    read.data.effectiveAdvertising === false,
    "requested configuration cannot activate ads",
  );
  c = await request({
    key: "advertising:shop",
    kind: "advertising",
    action: "save",
    version: configVersion,
    payload: defaultAds(),
    reason: "Restore every local advertising request off",
    confirm: true,
  });
  check(c.status === 200, "all ad requests restored off");
  const denied = await student.rpc("shop_editorial_change", {
    record_key: "article:ordinary-denied",
    record_kind: "article",
    record_payload: draft,
    expected_version: 0,
    operation: "save",
    change_reason: "Fictional ordinary direct RPC denial",
  });
  check(
    denied.error?.code === "42501",
    "direct RPC independently denies ordinary account",
  );
  const hidden = await student.from("shop_editorial_records").select("*");
  check(
    !hidden.error && hidden.data.length === 0,
    "direct ordinary table read returns no private drafts",
  );
  const archived = await request({key,kind:'article',action:'archive',version,reason:'Archive completed disposable local verification fixture',confirm:true});
  check(archived.status === 200 && archived.data.record.status === 'archived', 'temporary fictional article archived after verification');
  fs.mkdirSync("docs/prompt-07", { recursive: true });
  fs.writeFileSync(
    "docs/prompt-07/local-api-results.json",
    JSON.stringify(
      {
        target: "loopback3097 / bcn-shop-prompt07:57721",
        checks: checks.length,
        passed: checks,
        hosted: false,
        fictionalDraft: key, fictionalDraftArchived: true,
        allAdRequestsRestoredOff: true,
        publicCatalogSnapshotDate: "2026-12-12",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    `${checks.length} local Auth/API checks passed; fictional article archived; ad requests off`,
  );
})().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
});
