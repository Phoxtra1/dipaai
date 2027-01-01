import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
import { MODEL_PROVIDER_MAP } from "../_shared/systemConfig.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const ALLOWED = new Set([
  "/admin/health",
  "/admin/usage",
  "/admin/requests",
  "/v1/models",
  "/v1/chat/completions",
]);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authorization = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const gatewayUrl = Deno.env.get("DIPA_GATEWAY_URL");
    const gatewayKey = Deno.env.get("DIPA_GATEWAY_KEY");

    if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseKey || !serviceKey) {
      return new Response(JSON.stringify({ error: "Administrator sign-in required." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ error: "Your session is invalid or has expired." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const serviceClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: roles, error: roleError } = await serviceClient
      .from("user_roles").select("role").eq("user_id", authData.user.id);
    if (roleError || !roles?.some((row) => row.role === "admin")) {
      return new Response(JSON.stringify({ error: "Platform administrator access required." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const incoming = new URL(req.url);
    const path = incoming.searchParams.get("path") || "";
    if (!gatewayUrl || !gatewayKey) {
      const local = new URL(path, "https://cloud.internal");
      const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
      if (local.origin !== "https://cloud.internal" || !ALLOWED.has(local.pathname)) return reply({ error: "Gateway operation is not allowed." }, 400);
      if (req.method !== "GET") return reply({ error: "The custom Dipa model gateway is not configured. Customer chat uses Lovable Cloud." }, 503);
      if (local.pathname === "/admin/health") return reply({ status: Deno.env.get("LOVABLE_API_KEY") ? "ok" : "unavailable", service: "Lovable Cloud", workers: null, queueDepth: null, uptimeSeconds: null });
      if (local.pathname === "/admin/usage") {
        const { data: metrics, error: metricsError } = await serviceClient.rpc("dipa_operations_metrics");
        if (metricsError) return reply({ error: "Cloud usage metrics are unavailable." }, 503);
        return reply(metrics);
      }
      if (local.pathname === "/admin/requests") {
        const limit = Number(local.searchParams.get("limit") || 50);
        if (!Number.isInteger(limit) || limit < 1 || limit > 100) return reply({ error: "Request limit must be between 1 and 100." }, 400);
        const { data: requests, error: requestsError } = await serviceClient.from("usage_events")
          .select("id,model,tier,prompt_tokens,completion_tokens,total_tokens,latency_ms,status_code,streamed,created_at")
          .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(limit);
        return requestsError ? reply({ error: "Cloud request metrics are unavailable." }, 503) : reply(requests);
      }
      if (local.pathname === "/v1/models") return reply(Object.entries(MODEL_PROVIDER_MAP).map(([id, config]) => ({ id, provider: config.provider, model: config.model })));
      return reply({ error: "The custom Dipa model gateway is not configured." }, 503);
    }
    const target = new URL(path, gatewayUrl.endsWith("/") ? gatewayUrl : gatewayUrl + "/");
    const base = new URL(gatewayUrl);
    if (target.origin !== base.origin || !ALLOWED.has(target.pathname)) {
      return new Response(JSON.stringify({ error: "Gateway operation is not allowed." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const allowedMethod = req.method === "GET" ||
      (req.method === "POST" && target.pathname === "/v1/chat/completions");
    if (!allowedMethod) {
      return new Response(JSON.stringify({ error: "Gateway method is not allowed." }), {
        status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const upstream = await fetch(target, {
      method: req.method,
      headers: {
        Authorization: `Bearer ${gatewayKey}`,
        Accept: req.headers.get("Accept") || "application/json",
        ...(req.method === "POST" ? { "Content-Type": "application/json" } : {}),
      },
      ...(req.method === "POST" ? { body: await req.text() } : {}),
    });

    const headers = new Headers(corsHeaders);
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "application/json");
    headers.set("Cache-Control", "no-store");
    for (const name of ["X-AI-Provider", "X-AI-Model"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    console.error("admin gateway proxy error", error);
    return new Response(JSON.stringify({ error: "The platform gateway could not complete this request." }), {
      status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
