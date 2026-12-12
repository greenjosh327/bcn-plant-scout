import { articles } from "@/lib/articles";
import { editorialAccess, editorialError } from "@/lib/editorial/server";
import { configKey, parseAds, parseArticle } from "@/lib/editorial/model";
import type { CatalogRelationship } from "@/lib/editorial/model";
import { getCatalogProducts } from "@/lib/catalog-db";
import { getProductAvailableInventory } from "@/lib/inventory";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};
export async function GET(request: Request) {
  try {
    const { db } = await editorialAccess(request);
    const [records, history, products] = await Promise.all([
      db
        .from("shop_editorial_records")
        .select("*")
        .order("modified_at", { ascending: false }),
      db
        .from("shop_editorial_history")
        .select("*")
        .order("id", { ascending: false })
        .limit(500),
      getCatalogProducts({ strict: true }),
    ]);
    if (records.error || history.error) throw Error("Unavailable");
    const catalog: CatalogRelationship[] = products.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      available: getProductAvailableInventory(p),
      price: p.variations?.length
        ? Math.min(...p.variations.map((v) => v.price))
        : p.price,
      verifiedAt: "2026-12-12T09:57:53.230848+00:00",
      source:
        "Read-only public catalog snapshot acquired 2026-12-12; isolated local fixture",
      image: p.images[0],
    }));
    return Response.json(
      {
        records: records.data,
        history: history.data,
        retained: articles,
        catalog,
        effectiveAdvertising: false,
        publicPublication: false,
      },
      { headers },
    );
  } catch (e) {
    return editorialError(e);
  }
}
export async function POST(request: Request) {
  try {
    const { db } = await editorialAccess(request);
    if (Number(request.headers.get("content-length") ?? 0) > 180000)
      return Response.json(
        { error: "Draft is too large." },
        { status: 413, headers },
      );
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 180000)
      return Response.json(
        { error: "Draft is too large." },
        { status: 413, headers },
      );
    let x;
    try {
      x = JSON.parse(raw);
    } catch {
      return Response.json(
        { error: "Invalid request." },
        { status: 400, headers },
      );
    }
    if (
      !x.confirm ||
      typeof x.reason !== "string" ||
      x.reason.trim().length < 8 ||
      x.reason.length > 1000 ||
      !Number.isInteger(x.version) ||
      x.version < 0 ||
      typeof x.key !== "string" ||
      x.key.length > 200 ||
      !["save", "archive", "restore"].includes(x.action) ||
      !["article", "advertising"].includes(x.kind)
    )
      return Response.json(
        { error: "Confirm the operation, current version and change reason." },
        { status: 400, headers },
      );
    const payload =
      x.action === "save"
        ? x.kind === "article"
          ? parseArticle(x.payload)
          : parseAds(x.payload)
        : {};
    if (
      !payload ||
      (x.kind === "advertising" && x.key !== configKey) ||
      (x.kind === "article" && !/^article:[a-z0-9-]+$/.test(x.key))
    )
      return Response.json(
        { error: "Invalid private draft configuration." },
        { status: 400, headers },
      );
    if (x.action === "save" && x.kind === "article") {
      const ids = (payload as ReturnType<typeof parseArticle>)!
        .relatedProductIds;
      if (ids.length) {
        const products = await getCatalogProducts({ strict: true });
        if (ids.some((id) => !products.some((p) => p.id === id)))
          return Response.json(
            {
              error:
                "A related product cannot be verified. Reload the catalog before saving.",
            },
            { status: 400, headers },
          );
      }
    }
    const result = await db.rpc("shop_editorial_change", {
      record_key: x.key,
      record_kind: x.kind,
      record_payload: payload,
      expected_version: x.version,
      operation: x.action,
      change_reason: x.reason.trim(),
    });
    if (result.error)
      return Response.json(
        {
          error:
            "Change denied. Reload the current revision and check your normal admin session.",
        },
        { status: 409, headers },
      );
    return Response.json(
      {
        record: result.data,
        message:
          "Private revision saved. Public content and advertising remain unchanged.",
      },
      { headers },
    );
  } catch (e) {
    return editorialError(e);
  }
}
