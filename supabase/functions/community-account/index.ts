import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const allowedOrigins = new Set([
  "https://agrodias.onrender.com",
  "https://agrodias.es",
  "https://www.agrodias.es"
]);
const headersFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://agrodias.onrender.com",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json"
});
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: headersFor(origin) });

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed" }, 403, origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers: headersFor(origin) });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);

  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401, origin);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server configuration unavailable" }, 500, origin);

  let payload: { action?: string; confirmation?: string };
  try { payload = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, origin); }
  if (payload.action !== "delete_account" || payload.confirmation !== "DELETE") {
    return json({ error: "Explicit account deletion confirmation required" }, 400, origin);
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } }
  });
  const { data, error: authError } = await authClient.auth.getUser();
  if (authError || !data.user) return json({ error: "Invalid session" }, 401, origin);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: vaultFiles, error: vaultListError } = await admin.storage.from("worker-documents").list(data.user.id, { limit: 1000 });
  if (vaultListError) return json({ error: "Could not safely remove private documents. Account was not deleted." }, 500, origin);
  const vaultPaths = (vaultFiles || []).filter((file: { name?: string; id?: string }) => file.name && file.id).map((file: { name: string }) => data.user.id + "/" + file.name);
  if (vaultPaths.length) {
    const { error: vaultRemoveError } = await admin.storage.from("worker-documents").remove(vaultPaths);
    if (vaultRemoveError) return json({ error: "Could not safely remove private documents. Account was not deleted." }, 500, origin);
  }
  const revokeResponse = await fetch(url + "/auth/v1/logout?scope=global", {
    method: "POST",
    headers: { apikey: anonKey, Authorization: authorization }
  });
  if (!revokeResponse.ok && ![401, 403, 404].includes(revokeResponse.status)) {
    return json({ error: "Could not revoke active sessions. Try again." }, 500, origin);
  }
  const { error } = await admin.auth.admin.deleteUser(data.user.id);
  if (error) return json({ error: "Account deletion failed. Contact support before trying again." }, 500, origin);
  return json({ success: true }, 200, origin);
});
