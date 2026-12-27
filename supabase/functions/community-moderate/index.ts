import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const allowedOrigins = new Set([
  "https://agrodias.onrender.com",
  "https://agrodias.es",
  "https://www.agrodias.es"
]);
const headersFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://agrodias.onrender.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json"
});
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: headersFor(origin) });

async function readBoundedJson(request: Request, maxBytes = 4096): Promise<{ value?: Record<string, unknown>; status?: number }> {
  if (!request.body) return { status: 400 };
  try {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { status: 413 };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { status: 400 };
    return { value: parsed as Record<string, unknown> };
  } catch {
    return { status: 400 };
  }
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed" }, 403, origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers: headersFor(origin) });
  if (request.method !== "GET" && request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401, origin);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration unavailable" }, 500, origin);

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  const user = authData?.user;
  if (authError || !user) return json({ error: "Invalid session" }, 401, origin);
  if (user.app_metadata?.community_moderator !== true) return json({ error: "Moderator access required" }, 403, origin);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  if (request.method === "GET") {
    const [listings, posts, comments, reports, jobReports] = await Promise.all([
      admin.from("community_listings").select("id,listing_type,title,body,province_code,municipality,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(50),
      admin.from("community_posts").select("id,topic,title,body,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(50),
      admin.from("community_comments").select("id,listing_id,post_id,body,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
      admin.from("community_reports").select("id,listing_id,post_id,comment_id,reason,created_at").is("reviewed_at", null).order("created_at", { ascending: true }).limit(100),
      admin.from("external_job_reports").select("id,job_url,job_title,job_source,reason,created_at").eq("review_status", "pending").order("created_at", { ascending: true }).limit(100)
    ]);
    if (listings.error || posts.error || comments.error || reports.error || jobReports.error) return json({ error: "Could not load moderation queue" }, 500, origin);
    const reportRows = reports.data ?? [];
    const listingIds = reportRows.map((x: { listing_id: string | null }) => x.listing_id).filter(Boolean);
    const postIds = reportRows.map((x: { post_id: string | null }) => x.post_id).filter(Boolean);
    const commentIds = reportRows.map((x: { comment_id: string | null }) => x.comment_id).filter(Boolean);
    const [reportedListings, reportedPosts, reportedComments] = await Promise.all([
      listingIds.length ? admin.from("community_listings").select("id,title,body,status").in("id", listingIds) : Promise.resolve({ data: [], error: null }),
      postIds.length ? admin.from("community_posts").select("id,title,body,status").in("id", postIds) : Promise.resolve({ data: [], error: null }),
      commentIds.length ? admin.from("community_comments").select("id,body,status").in("id", commentIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (reportedListings.error || reportedPosts.error || reportedComments.error) return json({ error: "Could not load reported content" }, 500, origin);
    const targets = new Map<string, { kind: string; title: string; body: string; status: string }>();
    (reportedListings.data ?? []).forEach((x: { id: string; title: string; body: string; status: string }) => targets.set(x.id, { kind: "listing", title: x.title, body: x.body, status: x.status }));
    (reportedPosts.data ?? []).forEach((x: { id: string; title: string; body: string; status: string }) => targets.set(x.id, { kind: "post", title: x.title, body: x.body, status: x.status }));
    (reportedComments.data ?? []).forEach((x: { id: string; body: string; status: string }) => targets.set(x.id, { kind: "comment", title: "Reply", body: x.body, status: x.status }));
    const enrichedReports = reportRows.map((x: { listing_id: string | null; post_id: string | null; comment_id: string | null }) => ({
      ...x,
      reported_content: targets.get(x.listing_id ?? x.post_id ?? x.comment_id ?? "") ?? null
    }));
    return json({ listings: listings.data ?? [], posts: posts.data ?? [], comments: comments.data ?? [], reports: enrichedReports, job_reports: jobReports.data ?? [] }, 200, origin);
  }

  const parsedBody = await readBoundedJson(request);
  if (parsedBody.status) return json({ error: parsedBody.status === 413 ? "Request is too large" : "Invalid JSON" }, parsedBody.status, origin);
  const payload = parsedBody.value!;
  const kind = String(payload.kind ?? "");
  const id = String(payload.id ?? "");
  const status = String(payload.status ?? "");
  if (!["listing", "post", "comment", "report", "job_report"].includes(kind) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return json({ error: "Invalid moderation action" }, 400, origin);
  }

  if (kind === "job_report") {
    if (!["reviewed", "dismissed"].includes(status)) return json({ error: "Invalid job report action" }, 400, origin);
    const { data, error } = await admin.from("external_job_reports")
      .update({ review_status: status, reviewed_at: new Date().toISOString() })
      .eq("id", id).eq("review_status", "pending")
      .select("id,review_status").maybeSingle();
    if (error) return json({ error: "Could not update job report" }, 500, origin);
    if (!data) return json({ error: "Job report was already reviewed or does not exist" }, 404, origin);
    return json({ success: true, job_report: data }, 200, origin);
  }

  if (kind === "report") {
    if (!["reviewed", "remove_reported"].includes(String(status ?? ""))) return json({ error: "Invalid report action" }, 400, origin);
    const { data: report, error: reportError } = await admin.from("community_reports")
      .select("id,listing_id,post_id,comment_id,reviewed_at").eq("id", id).is("reviewed_at", null).maybeSingle();
    if (reportError || !report) return json({ error: "Report was already reviewed or does not exist" }, 404, origin);
    if (status === "remove_reported") {
      const target = report.listing_id ? ["community_listings", report.listing_id] :
        report.post_id ? ["community_posts", report.post_id] : ["community_comments", report.comment_id];
      const { error } = await admin.from(target[0]).update({ status: "removed", updated_at: new Date().toISOString() }).eq("id", target[1]);
      if (error) return json({ error: "Could not remove reported content" }, 500, origin);
    }
    const { error } = await admin.from("community_reports").update({ reviewed_at: new Date().toISOString() }).eq("id", id).is("reviewed_at", null);
    if (error) return json({ error: "Could not mark report reviewed" }, 500, origin);
    return json({ success: true, report_id: id }, 200, origin);
  }

  if (!["published", "hidden", "removed"].includes(String(status ?? ""))) return json({ error: "Invalid content status" }, 400, origin);
  const table = kind === "listing" ? "community_listings" : kind === "post" ? "community_posts" : "community_comments";
  const { data, error } = await admin.from(table)
    .update({ status: status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending")
    .select("id,status")
    .maybeSingle();
  if (error) return json({ error: "Could not update content" }, 500, origin);
  if (!data) return json({ error: "Content was already reviewed or does not exist" }, 404, origin);
  return json({ success: true, item: data }, 200, origin);
});
