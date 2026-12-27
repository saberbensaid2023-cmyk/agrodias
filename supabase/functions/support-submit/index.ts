import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const allowedOrigins = new Set([
  "https://agrodias.es",
  "https://www.agrodias.es",
  "https://agrodias.onrender.com"
]);
const headersFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://agrodias.es",
  "Access-Control-Allow-Headers": "apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
});
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: headersFor(origin) });

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
  if (request.method === "OPTIONS") return new Response("ok", { headers: headersFor(origin) });
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  if (!request.headers.get("apikey")) return reply({ error: "API key required" }, 401, origin);
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return reply({ error: "Request could not be verified. Please try again." }, 400, origin);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return reply({ error: "Support service is temporarily unavailable." }, 503, origin);

  const length = Number(request.headers.get("content-length") || "0");
  if (length > 9000) return reply({ error: "Message is too large." }, 413, origin);

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return reply({ error: "Invalid request." }, 400, origin); }

  // Honeypot: silently accept bot submissions without storing them.
  if (typeof body.website === "string" && body.website.trim()) return reply({ success: true }, 200, origin);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const category = typeof body.category === "string" ? body.category : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const categories = new Set(["technical", "tool", "content", "privacy", "suggestion", "other"]);
  if (name.length > 80 || subject.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !categories.has(category) || message.length < 20 || message.length > 4000) {
    return reply({ error: "Please check the form fields and try again." }, 400, origin);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("submit_support_message", {
    p_ip: ip, p_name: name, p_email: email, p_category: category, p_subject: subject, p_message: message
  });
  if (error) {
    if (error.message?.includes("rate_limit")) return reply({ error: "rate_limit" }, 429, origin);
    console.error("support submission failed", error.message);
    return reply({ error: "The message could not be saved. Please try again later." }, 500, origin);
  }
  return reply({ success: true, ticket: String(data).slice(0, 8).toUpperCase() }, 200, origin);
});
