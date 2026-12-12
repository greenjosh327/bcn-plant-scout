"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { supabase, completeAdminSessionHandoff } from "@/lib/supabase-browser";
import type { FieldArticle } from "@/lib/articles";
import {
  adPlacements,
  articleCategories,
  blankArticle,
  configKey,
  defaultAds,
  parseAds,
  parseArticle,
  retainedDraft,
  scenarioBaseline,
  shopProjection,
  type AdConfig,
  type ArticleDraft,
  type CatalogRelationship,
  type EditorialRecord,
  type EditorialHistory,
  type ShopScenario,
} from "@/lib/editorial/model";
import { ShopEditorialPreview } from "./shop-editorial-preview";
type Snapshot = {
  records: EditorialRecord[];
  history: EditorialHistory[];
  retained: FieldArticle[];
  catalog: CatalogRelationship[];
};
const control =
  "mt-1 min-h-11 w-full min-w-0 rounded-md border border-pine/30 bg-white px-3 py-2";
export function ShopEditorialWorkspace() {
  const [token, setToken] = useState(""),
    [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [message, setMessage] = useState(
      "Checking the existing Shop admin session…",
    ),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState<
      "articles" | "advertising" | "preview" | "planning"
    >("articles"),
    [selected, setSelected] = useState(""),
    [draft, setDraft] = useState<ArticleDraft>(blankArticle),
    [ads, setAds] = useState<AdConfig>(defaultAds),
    [query, setQuery] = useState(""),
    [reason, setReason] = useState(""),
    [confirm, setConfirm] = useState(false),
    [previewMode, setPreviewMode] = useState<"none" | "one" | "multiple">(
      "none",
    ),
    [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  async function load(accessToken: string) {
    const r = await fetch("/api/admin/editorial", {
      headers: { Authorization: "Bearer " + accessToken },
      cache: "no-store",
    });
    const data = await r.json();
    if (!r.ok) throw Error(data.error || "Editorial backend unavailable.");
    setSnapshot(data);
    const config = data.records.find(
      (r: EditorialRecord) => r.stable_key === configKey,
    );
    if (config) {
      const parsed = parseAds(config.payload);
      if (parsed) setAds(parsed);
    }
    return data as Snapshot;
  }
  useEffect(() => {
    let alive = true;
    async function initialize() {
      if (!supabase) {
        setMessage("Existing Supabase configuration is unavailable.");
        return;
      }
      await completeAdminSessionHandoff();
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (!data.session) {
        setMessage("Sign in with an existing Shop admin account.");
        return;
      }
      setToken(data.session.access_token);
      try {
        await load(data.session.access_token);
        if (alive)
          setMessage(
            "Private workspace ready. Public articles and advertising remain unchanged.",
          );
      } catch (e) {
        if (alive) setMessage((e as Error).message);
      }
    }
    void initialize();
    return () => {
      alive = false;
    };
  }, []);
  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    const f = new FormData(e.currentTarget),
      r = await supabase.auth.signInWithPassword({
        email: String(f.get("email")),
        password: String(f.get("password")),
      });
    if (r.error || !r.data.session) {
      setMessage("Normal Shop sign-in failed. Check your account.");
      setBusy(false);
      return;
    }
    const t = r.data.session.access_token;
    setToken(t);
    try {
      await load(t);
      setMessage("Existing admin session verified.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const current = snapshot?.records.find((r) => r.stable_key === selected),
    adRecord = snapshot?.records.find((r) => r.stable_key === configKey);
  async function change(
    kind: "article" | "advertising",
    action: "save" | "archive" | "restore",
    payload: ArticleDraft | AdConfig,
  ) {
    const key =
        kind === "advertising"
          ? configKey
          : selected || "article:" + draft.slug,
      record = kind === "advertising" ? adRecord : current;
    if (!confirm || reason.trim().length < 8) {
      setMessage(
        "Confirm the private change and enter a reason of at least8characters.",
      );
      return;
    }
    if (
      action === "save" &&
      !(kind === "article" ? parseArticle(payload) : parseAds(payload))
    ) {
      setMessage(
        "Check title, slug, required body, lengths, dates, citations, image attribution and identifiers.",
      );
      return;
    }
    if (
      !window.confirm(
        "Save this private change? No public article or advertising will activate.",
      )
    )
      return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/editorial", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            key,
            kind,
            action,
            payload,
            version: record?.version ?? 0,
            reason,
            confirm: true,
          }),
        }),
        result = await r.json();
      if (!r.ok) throw Error(result.error);
      await load(token);
      if (kind === "article") setSelected(key);
      setMessage(result.message);
      setReason("");
      setConfirm(false);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function choose(record: EditorialRecord) {
    setSelected(record.stable_key);
    const a = parseArticle(record.payload);
    if (a) setDraft(a);
    setReason("");
    setConfirm(false);
  }
  const changeControls = (
    <>
      <label className="block">
        Change reason
        <input
          className={control}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          minLength={8}
          maxLength={1000}
        />
      </label>
      <label className="my-4 flex items-start gap-3">
        <input
          type="checkbox"
          checked={confirm}
          onChange={(e) => setConfirm(e.target.checked)}
        />{" "}
        Confirm private revision only; no publication, provider connection or
        activation.
      </label>
    </>
  );
  return (
    <main className="container min-w-0 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black text-pine">
          Editorial and advertising
        </h1>
        <Link className="button button-secondary" href="/admin">
          Shop administration
        </Link>
      </div>
      <p className="mb-5 rounded-lg border border-pine/20 bg-white p-4">
        Private working drafts. Advertising and Auto ads are release-locked off.
        Public articles, commerce, inventory and existing analytics are
        unchanged. This backend is enabled only in the approved local test
        environment.
      </p>
      <p role="status" className="my-4 break-words font-semibold">
        {message}
      </p>
      {!token ? (
        <form onSubmit={signIn} className="field-card max-w-lg space-y-4 p-5">
          <h2 className="text-xl font-bold">Existing Shop admin sign-in</h2>
          <label className="block">
            Email
            <input
              name="email"
              type="email"
              className={control}
              autoComplete="username"
              required
            />
          </label>
          <label className="block">
            Password
            <input
              name="password"
              type="password"
              className={control}
              autoComplete="current-password"
              required
            />
          </label>
          <button className="button button-primary" disabled={busy}>
            Sign in
          </button>
        </form>
      ) : !snapshot ? (
        <button
          className="button button-secondary"
          onClick={() => void load(token).catch((e) => setMessage(e.message))}
        >
          Retry authorized read
        </button>
      ) : (
        <>
          <nav
            aria-label="Shop editorial workspace"
            className="mb-6 flex flex-wrap gap-3"
          >
            {(["articles", "advertising", "preview", "planning"] as const).map(
              (t) => (
                <button
                  key={t}
                  className={
                    "button " +
                    (tab === t ? "button-primary" : "button-secondary")
                  }
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {t === "articles"
                    ? "Articles"
                    : t === "advertising"
                      ? "Advertising"
                      : t === "preview"
                        ? "Private preview"
                        : "Revenue planning"}
                </button>
              ),
            )}
          </nav>
          {tab === "articles" && (
            <div className="grid min-w-0 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <aside className="field-card min-w-0 space-y-4 p-4">
                <label className="block">
                  Search drafts
                  <input
                    className={control}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <button
                  className="button button-secondary"
                  onClick={() => {
                    setSelected("");
                    setDraft(blankArticle());
                  }}
                >
                  New private draft
                </button>
                <h2 className="font-bold">Retained published articles</h2>
                <p className="text-sm">
                  Create an unpublished working copy. Saving never changes the
                  public source.
                </p>
                {snapshot.retained.map((a) => (
                  <button
                    className="block min-h-11 w-full break-words rounded-md border border-pine/20 p-2 text-left"
                    key={a.slug}
                    onClick={() => {
                      setSelected("");
                      setDraft(retainedDraft(a));
                    }}
                  >
                    {a.title}
                  </button>
                ))}
                <h2 className="font-bold">Private versions</h2>
                {snapshot.records
                  .filter(
                    (r) =>
                      r.kind === "article" &&
                      JSON.stringify(r.payload)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                  )
                  .map((r) => (
                    <button
                      className="block min-h-11 w-full break-words rounded-md border border-pine/20 p-2 text-left"
                      key={r.stable_key}
                      onClick={() => choose(r)}
                    >
                      {(r.payload as ArticleDraft).title} · {r.status} · v
                      {r.version}
                    </button>
                  ))}
              </aside>
              <section className="field-card min-w-0 space-y-4 p-5">
                <h2 className="text-2xl font-bold">Article working draft</h2>
                <p>
                  Publication: private only.{" "}
                  {draft.sourceSlug
                    ? "Retained public source: " + draft.sourceSlug
                    : "No public article created."}
                </p>
                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["title", "Title"],
                      ["slug", "URL slug"],
                      ["summary", "Summary"],
                      ["author", "Author"],
                      ["image", "Featured image URL or existing /images path"],
                      ["imageAlt", "Image alternative text"],
                      ["publicationDate", "Proposed publication date"],
                      ["updatedDate", "Last updated date"],
                      ["seoTitle", "SEO title"],
                      ["metaDescription", "Meta description"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="block min-w-0">
                      {label}
                      <input
                        className={control}
                        type={key.endsWith("Date") ? "date" : "text"}
                        value={draft[key]}
                        onChange={(e) =>
                          setDraft({ ...draft, [key]: e.target.value })
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Category
                    <select
                      className={control}
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({ ...draft, category: e.target.value })
                      }
                    >
                      {articleCategories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Future advertising eligibility
                    <select
                      className={control}
                      value={draft.adEligibility}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          adEligibility: e.target
                            .value as ArticleDraft["adEligibility"],
                        })
                      }
                    >
                      <option value="excluded">Excluded</option>
                      <option value="review-requested">
                        Review requested — not approval
                      </option>
                    </select>
                  </label>
                  <label className="sm:col-span-2">
                    Tags (comma separated)
                    <input
                      className={control}
                      value={draft.tags.join(", ")}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          tags: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </label>
                </div>
                <label className="block">
                  Article body (paragraphs, plain text)
                  <textarea
                    className={control}
                    rows={12}
                    value={draft.body}
                    onChange={(e) =>
                      setDraft({ ...draft, body: e.target.value })
                    }
                  />
                </label>
                <h3 className="text-lg font-bold">Source references</h3>
                {draft.sources.map((s, i) => (
                  <div className="grid min-w-0 gap-3 sm:grid-cols-2" key={i}>
                    <label>
                      Source label {i + 1}
                      <input
                        className={control}
                        value={s.label}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            sources: draft.sources.map((s, n) =>
                              n === i ? { ...s, label: e.target.value } : s,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Source HTTPS URL {i + 1}
                      <input
                        className={control}
                        value={s.url}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            sources: draft.sources.map((s, n) =>
                              n === i ? { ...s, url: e.target.value } : s,
                            ),
                          })
                        }
                      />
                    </label>
                    <button
                      className="button button-secondary"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sources: draft.sources.filter((_, n) => n !== i),
                        })
                      }
                    >
                      Remove source {i + 1}
                    </button>
                  </div>
                ))}
                <button
                  className="button button-secondary"
                  disabled={draft.sources.length >= 30}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sources: [...draft.sources, { label: "", url: "" }],
                    })
                  }
                >
                  Add source reference
                </button>
                <fieldset className="min-w-0 rounded-md border border-pine/20 p-4">
                  <legend>Related actual BCN catalog products</legend>
                  <p className="mb-3 text-sm">
                    Local testing uses the dated public catalog snapshot; no
                    stock or price is written.
                  </p>
                  {snapshot.catalog.map((p) => (
                    <label
                      className="my-2 flex min-h-11 items-start gap-3"
                      key={p.id}
                    >
                      <input
                        type="checkbox"
                        checked={draft.relatedProductIds.includes(p.id)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            relatedProductIds: e.target.checked
                              ? [...draft.relatedProductIds, p.id]
                              : draft.relatedProductIds.filter(
                                  (id) => id !== p.id,
                                ),
                          })
                        }
                      />
                      <span>
                        {p.name} ·{" "}
                        {p.available > 0 ? "available" : "unavailable"}
                      </span>
                    </label>
                  ))}
                </fieldset>
                {changeControls}
                <div className="flex flex-wrap gap-3">
                  <button
                    className="button button-primary"
                    disabled={busy || current?.status === "archived"}
                    onClick={() => void change("article", "save", draft)}
                  >
                    Save private revision
                  </button>
                  <button
                    className="button button-secondary"
                    onClick={() => setTab("preview")}
                  >
                    Preview working copy
                  </button>
                  {current && (
                    <button
                      className="button button-secondary"
                      disabled={busy}
                      onClick={() =>
                        void change(
                          "article",
                          current.status === "archived" ? "restore" : "archive",
                          draft,
                        )
                      }
                    >
                      {current.status === "archived"
                        ? "Restore draft"
                        : "Archive draft"}
                    </button>
                  )}
                </div>
                {current && (
                  <section>
                    <h3 className="mt-6 text-xl font-bold">Revision history</h3>
                    {snapshot.history
                      .filter((h) => h.record_key === current.stable_key)
                      .map((h) => (
                        <details
                          key={h.id}
                          className="my-3 min-w-0 rounded-md border p-3"
                        >
                          <summary>
                            Version {h.version} · {h.action} · {h.at}
                          </summary>
                          <p className="my-3">{h.reason}</p>
                          <button
                            className="button button-secondary"
                            onClick={() => {
                              const parsed = parseArticle(h.current.payload);
                              if (parsed) {
                                setDraft(parsed);
                                setMessage(
                                  "Historical payload loaded as a working copy. Save a new revision to restore; original history remains.",
                                );
                              }
                            }}
                          >
                            Load this version as working copy
                          </button>
                        </details>
                      ))}
                  </section>
                )}
              </section>
            </div>
          )}
          {tab === "advertising" && (
            <section className="field-card min-w-0 space-y-5 p-5">
              <h2 className="text-2xl font-bold">Advertising configuration</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ["Requested", ads.requested ? "On — request only" : "Off"],
                  ["Effective", "Disabled — release locked"],
                  ["Auto ads", "Disabled"],
                  ["Active placements", "0"],
                  [
                    "Eligible published articles",
                    "0 approved; live serving unavailable",
                  ],
                  ["Last saved", adRecord?.modified_at ?? "Not yet saved"],
                ].map(([label, value]) => (
                  <div
                    className="rounded-lg border border-pine/20 bg-sage/30 p-4"
                    key={label}
                  >
                    <h3 className="font-bold">{label}</h3>
                    <p className="mt-2 break-words">{value}</p>
                  </div>
                ))}
              </div>
              <label className="block">
                Publisher ID
                <input
                  className={control}
                  value={ads.publisherId}
                  placeholder="Not configured"
                  onChange={(e) =>
                    setAds({ ...ads, publisherId: e.target.value })
                  }
                />
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={ads.requested}
                  onChange={(e) =>
                    setAds({ ...ads, requested: e.target.checked })
                  }
                />{" "}
                Request future article advertising (cannot activate)
              </label>
              <button
                className="button button-secondary"
                onClick={() =>
                  setAds((c) => ({
                    ...c,
                    requested: false,
                    placements: Object.fromEntries(
                      adPlacements.map((p) => [
                        p,
                        { ...c.placements[p], requested: false },
                      ]),
                    ) as AdConfig["placements"],
                  }))
                }
              >
                Disable all requests
              </button>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  Site approval
                  <select
                    className={control}
                    value={ads.approval}
                    onChange={(e) =>
                      setAds({
                        ...ads,
                        approval: e.target.value as AdConfig["approval"],
                      })
                    }
                  >
                    <option value="unknown">Not verified</option>
                    <option value="pending">Pending — reported</option>
                    <option value="ready-reported">
                      Ready — reported, not verified
                    </option>
                  </select>
                </label>
                <label>
                  Consent readiness
                  <select
                    className={control}
                    value={ads.consent}
                    onChange={(e) =>
                      setAds({
                        ...ads,
                        consent: e.target.value as AdConfig["consent"],
                      })
                    }
                  >
                    <option value="not-configured">Not configured</option>
                    <option value="review-pending">Review pending</option>
                  </select>
                </label>
              </div>
              {adPlacements.map((p) => (
                <fieldset
                  className="min-w-0 rounded-lg border border-pine/20 p-4"
                  key={p}
                >
                  <legend>{p}</legend>
                  <p>
                    Article-only · effective off ·{" "}
                    {p === "long-article"
                      ? "minimum 1,200 words"
                      : "minimum 400 words"}{" "}
                    for private samples
                  </p>
                  <div className="my-3 flex flex-wrap gap-5">
                    {(["requested", "desktop", "mobile"] as const).map((k) => (
                      <label
                        className="flex min-h-11 items-center gap-2"
                        key={k}
                      >
                        <input
                          type="checkbox"
                          checked={ads.placements[p][k]}
                          onChange={(e) =>
                            setAds({
                              ...ads,
                              placements: {
                                ...ads.placements,
                                [p]: {
                                  ...ads.placements[p],
                                  [k]: e.target.checked,
                                },
                              },
                            })
                          }
                        />
                        {k}
                      </label>
                    ))}
                  </div>
                  <label>
                    Ad unit ID
                    <input
                      className={control}
                      value={ads.placements[p].unitId}
                      onChange={(e) =>
                        setAds({
                          ...ads,
                          placements: {
                            ...ads.placements,
                            [p]: {
                              ...ads.placements[p],
                              unitId: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </label>
                </fieldset>
              ))}
              {changeControls}
              <button
                className="button button-primary"
                disabled={busy}
                onClick={() => void change("advertising", "save", ads)}
              >
                Save advertising requests
              </button>
              <h3 className="text-xl font-bold">Activation requirements</h3>
              <p>
                Verified legitimate account and root-site approval, real
                identifiers, current source rights, legal/consent and ethics
                review, isolated hosted setup, and separate founder
                advertising/production authorization. No provider integration or
                reporting is connected.
              </p>
              <h3 className="text-xl font-bold">
                Advertising configuration history
              </h3>
              {snapshot.history
                .filter((h) => h.record_key === configKey)
                .map((h) => (
                  <p key={h.id}>
                    v{h.version} · {h.at} · {h.reason}
                  </p>
                ))}
            </section>
          )}
          {tab === "preview" && (
            <>
              <section className="field-card mb-6 grid min-w-0 gap-4 p-4 sm:grid-cols-2">
                <label>
                  Layout sample
                  <select
                    className={control}
                    value={previewMode}
                    onChange={(e) =>
                      setPreviewMode(e.target.value as typeof previewMode)
                    }
                  >
                    <option value="none">Article without advertising</option>
                    <option value="one">One proposed placement</option>
                    <option value="multiple">
                      Long article / multiple placements
                    </option>
                  </select>
                </label>
                <label>
                  Device settings
                  <select
                    className={control}
                    value={device}
                    onChange={(e) => setDevice(e.target.value as typeof device)}
                  >
                    <option value="desktop">Desktop</option>
                    <option value="mobile">Mobile</option>
                  </select>
                </label>
                <p className="sm:col-span-2 text-sm">
                  Unsaved working-copy preview only. Per-article exclusions and
                  device choices apply. No placeholder appears on actual public
                  articles or commerce pages. The 400/1,200-word thresholds are
                  proposed BCN rules, not Google requirements.
                </p>
              </section>
              <ShopEditorialPreview
                article={draft}
                ads={ads}
                catalog={snapshot.catalog}
                mode={previewMode}
                device={device}
              />
            </>
          )}
          {tab === "planning" && <ShopRevenuePlanner />}
        </>
      )}
    </main>
  );
}
export function ShopRevenuePlanner() {
  const [values, setValues] = useState<Record<keyof ShopScenario, string>>(
      () =>
        Object.fromEntries(
          Object.entries(scenarioBaseline).map(([k, v]) => [k, String(v)]),
        ) as Record<keyof ShopScenario, string>,
    ),
    result = shopProjection(
      Object.fromEntries(
        Object.entries(values).map(([k, v]) => [
          k,
          v.trim() === "" ? NaN : Number(v),
        ]),
      ) as ShopScenario,
    ),
    money = (v: number) =>
      v.toLocaleString("en-US", { style: "currency", currency: "USD" });
  return (
    <section className="field-card space-y-5 p-5">
      <h2 className="text-2xl font-bold">Article revenue planning</h2>
      <p>
        Illustrative assumptions only. No actual orders, revenue, profit,
        attribution or inventory are inferred. Product click and conversion
        rates apply sequentially to all article views; advertising uses only the
        eligible share.
      </p>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        {(
          [
            ["views", "Monthly article page views"],
            ["eligiblePercent", "Advertising-eligible percentage"],
            ["rpm", "Estimated page RPM (USD)"],
            ["clickPercent", "Article-to-product click percentage"],
            ["conversionPercent", "Product conversion percentage"],
            ["averageOrder", "Average order value (USD)"],
            ["profitPerOrder", "Gross profit per order (USD)"],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              className={control}
              type="number"
              min="0"
              max={key.endsWith("Percent") ? 100 : 1e12}
              step="any"
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {result ? (
        <dl aria-live="polite" className="grid gap-4 sm:grid-cols-2">
          {[
            ["Estimated monthly advertising", money(result.monthlyAds)],
            ["Estimated annual advertising", money(result.annualAds)],
            [
              "Estimated monthly article-assisted orders",
              result.orders.toLocaleString("en-US"),
            ],
            ["Estimated monthly product revenue", money(result.productRevenue)],
            [
              "Estimated monthly product gross profit",
              money(result.productGrossProfit),
            ],
            [
              "Combined monthly ads and product gross profit",
              money(result.combined),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p role="alert">
          Enter finite nonnegative values and percentages from 0 to 100.
        </p>
      )}
      <p className="text-sm">
        Fractional projected orders are expectations, not placed orders.
        Combined value is not net operating income: overhead, returns, tax and
        other costs remain outside this model.
      </p>
      <button
        className="button button-secondary"
        onClick={() =>
          setValues(
            Object.fromEntries(
              Object.entries(scenarioBaseline).map(([k, v]) => [k, String(v)]),
            ) as Record<keyof ShopScenario, string>,
          )
        }
      >
        Reset assumptions
      </button>
    </section>
  );
}
