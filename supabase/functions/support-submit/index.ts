import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const allowedOrigins = new Set(["https://agrodias.es","https://www.agrodias.es","https://agrodias.onrender.com"]);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://agrodias.es",
  "Access-Control-Allow-Headers": "apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
});
const respond = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) return respond({ error: "Origin not allowed" }, 403, origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405, origin);
  if (!request.headers.get("apikey")) return respond({ error: "API key required" }, 401, origin);
  // Hosted Supabase Edge Functions are fronted by Cloudflare. Do not trust
  // x-forwarded-for: callers can prepend forged values to that header.
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) return respond({ error: "Request could not be verified. Please try again." }, 400, origin);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "Support service is temporarily unavailable." }, 503, origin);
  // Read at most 9,001 bytes. Checking size after request.text() would
  // still buffer an arbitrarily large body before rejecting it.
  let rawBody: string;
  try {
    if (!request.body) return respond({ error: "Invalid request." }, 400, origin);
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > 9000) {
        await reader.cancel();
        return respond({ error: "Message is too large." }, 413, origin);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    rawBody = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return respond({ error: "Invalid request." }, 400, origin);
  }
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond({ error: "Invalid request." }, 400, origin);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return respond({ error: "Invalid request." }, 400, origin);
  }
  if (typeof body.website === "string" && body.website.trim()) return respond({ success: true }, 200, origin);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const category = typeof body.category === "string" ? body.category : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const categories = new Set(["technical","tool","content","privacy","suggestion","other"]);
  if (name.length > 80 || subject.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !categories.has(category) || message.length < 20 || message.length > 4000) {
    return respond({ error: "Please check the form fields and try again." }, 400, origin);
  }
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("submit_support_message", {
    p_ip: ip, p_name: name, p_email: email, p_category: category, p_subject: subject, p_message: message
  });
  if (error) {
    if (error.message?.includes("rate_limit")) return respond({ error: "rate_limit" }, 429, origin);
    console.error("support submission failed", error.message);
    return respond({ error: "The message could not be saved. Please try again later." }, 500, origin);
  }
  return respond({ success: true, ticket: String(data).slice(0,8).toUpperCase() }, 200, origin);
});