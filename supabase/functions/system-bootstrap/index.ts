import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
import { validateVersion } from "../_shared/versionControl.ts";
import { getFeatureFlags } from "../_shared/featureManager.ts";
import { KILL_SWITCH, APP_VERSION } from "../_shared/systemConfig.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { appVersion = APP_VERSION, platform = "web" } = body;
    const authorization = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !supabaseKey) {
      return new Response(JSON.stringify({ error: "Please sign in to continue." }), {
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
    const { data: profile, error: profileError } = await userClient
      .from("profiles").select("plan").eq("user_id", authData.user.id).maybeSingle();
    if (profileError) {
      return new Response(JSON.stringify({ error: "Could not verify account permissions." }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userPlan = profile?.plan ?? "free";

    // 1. Version validation
    const version = validateVersion(appVersion, platform);

    // 2. Model routing

    // 3. Feature flags
    const featureFlags = getFeatureFlags(userPlan);

    // 4. System status
    const systemStatus = {
      operational: !KILL_SWITCH.aiSystemDisabled,
      message: KILL_SWITCH.aiSystemDisabled
        ? "AI services are temporarily unavailable for maintenance."
        : "All systems operational.",
      disabledFeatures: KILL_SWITCH.disabledFeatures,
      estimatedRecovery: KILL_SWITCH.estimatedRecovery,
    };

    return new Response(
      JSON.stringify({
        version,
        featureFlags,
        systemStatus,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("bootstrap error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Bootstrap failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
