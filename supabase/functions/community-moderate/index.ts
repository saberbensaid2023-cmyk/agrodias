import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://agrodias.onrender.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json"
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "GET" && request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration unavailable" }, 500);

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  const user = authData?.user;
  if (authError || !user) return json({ error: "Invalid session" }, 401);
  if (user.app_metadata?.community_moderator !== true) return json({ error: "Moderator access required" }, 403);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  if (request.method === "GET") {
    const [listings, posts, comments, reports] = await Promise.all([
      admin.from("community_listings").select("id,listing_type,title,body,province_code,municipality,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(50),
      admin.from("community_posts").select("id,topic,title,body,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(50),
      admin.from("community_comments").select("id,listing_id,post_id,body,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
      admin.from("community_reports").select("id,listing_id,post_id,comment_id,reason,created_at").is("reviewed_at", null).order("created_at", { ascending: true }).limit(100)
    ]);
    if (listings.error || posts.error || comments.error || reports.error) return json({ error: "Could not load moderation queue" }, 500);
    return json({ listings: listings.data ?? [], posts: posts.data ?? [], comments: comments.data ?? [], reports: reports.data ?? [] });
  }

  let payload: { kind?: string; id?: string; status?: string };
  try { payload = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!["listing", "post", "comment", "report"].includes(payload.kind ?? "") ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.id ?? "")) {
    return json({ error: "Invalid moderation action" }, 400);
  }

  if (payload.kind === "report") {
    if (!["reviewed", "remove_reported"].includes(payload.status ?? "")) return json({ error: "Invalid report action" }, 400);
    const { data: report, error: reportError } = await admin.from("community_reports")
      .select("id,listing_id,post_id,comment_id,reviewed_at").eq("id", payload.id).is("reviewed_at", null).maybeSingle();
    if (reportError || !report) return json({ error: "Report was already reviewed or does not exist" }, 404);
    if (payload.status === "remove_reported") {
      const target = report.listing_id ? ["community_listings", report.listing_id] :
        report.post_id ? ["community_posts", report.post_id] : ["community_comments", report.comment_id];
      const { error } = await admin.from(target[0]).update({ status: "removed", updated_at: new Date().toISOString() }).eq("id", target[1]);
      if (error) return json({ error: "Could not remove reported content" }, 500);
    }
    const { error } = await admin.from("community_reports").update({ reviewed_at: new Date().toISOString() }).eq("id", payload.id).is("reviewed_at", null);
    if (error) return json({ error: "Could not mark report reviewed" }, 500);
    return json({ success: true, report_id: payload.id });
  }

  if (!["published", "hidden", "removed"].includes(payload.status ?? "")) return json({ error: "Invalid content status" }, 400);
  const table = payload.kind === "listing" ? "community_listings" : payload.kind === "post" ? "community_posts" : "community_comments";
  const { data, error } = await admin.from(table)
    .update({ status: payload.status, updated_at: new Date().toISOString() })
    .eq("id", payload.id)
    .eq("status", "pending")
    .select("id,status")
    .maybeSingle();
  if (error) return json({ error: "Could not update content" }, 500);
  if (!data) return json({ error: "Content was already reviewed or does not exist" }, 404);
  return json({ success: true, item: data });
});
