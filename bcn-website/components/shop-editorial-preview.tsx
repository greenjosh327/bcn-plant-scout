import Link from "next/link";
import {
  adPlacements,
  placementEligibility,
  relatedProducts,
  type ArticleDraft,
  type AdConfig,
  type CatalogRelationship,
} from "@/lib/editorial/model";
export function ShopEditorialPreview({
  article,
  ads,
  catalog,
  mode = "none",
  device = "desktop",
}: {
  article: ArticleDraft;
  ads: AdConfig;
  catalog: CatalogRelationship[];
  mode?: "none" | "one" | "multiple";
  device?: "desktop" | "mobile";
}) {
  const paragraphs = article.body.split(/\n\s*\n/).filter(Boolean),
    words = article.body.trim().split(/\s+/).filter(Boolean).length,
    allowed = article.adEligibility === "review-requested" && words >= 400;
  const placeholder = (p: (typeof adPlacements)[number]) => {
    const reasons = placementEligibility(
      p,
      `/articles/${article.slug}`,
      article,
      device,
      ads,
      false,
    );
    if (
      !allowed ||
      !ads.placements[p][device] ||
      (p === "long-article" && words < 1200)
    )
      return null;
    return (
      <aside
        aria-label="Private advertising placement preview"
        className="my-8 rounded-md border-2 border-dashed border-stone/40 bg-sage/20 px-4 py-8 text-center"
      >
        <p className="font-bold">
          Advertising placement — private preview only.
        </p>
        <p className="mt-2 text-sm">
          {p} · no provider request ·{" "}
          {reasons.effective ? "" : "effective advertising disabled"}
        </p>
      </aside>
    );
  };
  return (
    <article className="mx-auto min-w-0 max-w-4xl space-y-5 break-words rounded-lg border border-pine/15 bg-white p-5 md:p-8">
      <p className="text-xs font-bold uppercase tracking-widest text-stone">
        Private article draft · unpublished working version
      </p>
      <h2 className="text-3xl font-black text-pine">
        {article.title || "Untitled draft"}
      </h2>
      <p className="text-lg leading-8">{article.summary}</p>
      <p className="text-sm text-stone">
        {article.author || "Author attribution pending"} · {article.category} ·
        Proposed publication: {article.publicationDate || "Unscheduled"} ·
        Updated: {article.updatedDate || "Not entered"}
      </p>
      {article.image && (
        // eslint-disable-next-line @next/next/no-img-element -- Private authored-image preview must not introduce optimization requests.
        <img
          src={article.image}
          alt={article.imageAlt}
          className="max-h-96 w-full rounded-lg object-cover"
        />
      )}
      {mode !== "none" && !allowed && (
        <p className="rounded-md border p-3 text-sm">
          Article remains advertising-free: opt-out or short article. Samples
          require a review request and at least 400 words; multiple placements
          require 1,200 words.
        </p>
      )}
      {paragraphs.map((p, i) => (
        <div key={i}>
          <p className="whitespace-pre-wrap text-lg leading-8">{p}</p>
          {i === 0 && mode !== "none" && placeholder("after-introduction")}
          {mode === "multiple" &&
            i === Math.floor(paragraphs.length / 2) &&
            placeholder("long-article")}
        </div>
      ))}
      {mode === "multiple" && placeholder("after-content")}
      {!!article.sources.length && (
        <section>
          <h3 className="text-xl font-bold">Source references</h3>
          <ul className="mt-3 space-y-2">
            {article.sources.map((s, i) => (
              <li key={i}>
                <a
                  href={s.url}
                  className="break-all underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!article.relatedProductIds.length && (
        <section className="border-t border-pine/15 pt-6">
          <h3 className="text-xl font-bold text-pine">
            Related Base Camp North products
          </h3>
          <p className="my-2 text-sm">
            BCN catalog recommendations, separate from third-party advertising.
            Verify live availability before ordering; local previews use the
            dated public catalog snapshot.
          </p>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {relatedProducts(article.relatedProductIds, catalog).map((p) => (
              <div
                className="min-w-0 rounded-lg border border-pine/20 bg-sage/30 p-4"
                key={p.id}
              >
                {p.state === "unknown" ? (
                  <p>
                    Related product unavailable; catalog record cannot be
                    verified.
                  </p>
                ) : (
                  <>
                    <h4 className="font-bold">{p.name}</h4>
                    <p className="my-2 text-sm">
                      {p.category} ·{" "}
                      {p.state === "available"
                        ? "Available in verified catalog snapshot"
                        : "Currently unavailable"}
                    </p>
                    <p className="text-sm">
                      Verified {p.verifiedAt.slice(0, 10)}
                    </p>
                    {p.state === "available" && (
                      <Link
                        className="mt-3 inline-flex min-h-11 items-center font-bold text-rust underline"
                        href={`https://shop.basecampnorthpa.com/shop/product/${encodeURIComponent(p.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View current BCN product
                      </Link>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
