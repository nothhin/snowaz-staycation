import { createPublicSupabaseClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return Response.json({ status: "skipped", reason: "supabase_not_configured" }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("expire_stale_snowaz_holds");
  if (error) {
    return Response.json({ status: "error", message: "Failed to expire stale holds" }, { status: 500 });
  }

  return Response.json(
    { status: "ok", expiredCount: Number(data ?? 0), ranAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
