import { createClient } from "@supabase/supabase-js";
import { requireAdmin } from "../admin-api";
import { getSupabaseServiceClient } from "../supabase-service";
import { editorialBackendAllowed } from "./model";
export async function editorialAccess(request: Request) {
  if (
    !editorialBackendAllowed(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SHOP_EDITORIAL_MODE,
    )
  )
    throw Object.assign(
      new Error(
        "Editorial backend is not enabled for an isolated local environment. No hosted change was made.",
      ),
      { status: 503 },
    );
  const service = getSupabaseServiceClient(),
    access = await requireAdmin(request, service);
  if ("error" in access)
    throw Object.assign(new Error(access.error), { status: access.status });
  const token = request.headers.get("authorization")!;
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: token } },
    },
  );
  return { db, user: access.user };
}
export function editorialError(e: unknown) {
  const status =
    e && typeof e === "object" && "status" in e ? Number(e.status) : 500;
  return Response.json(
    {
      error:
        status === 500
          ? "Editorial data unavailable. No save is represented as successful."
          : (e as Error).message,
    },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}
