import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { validateVersion } from "../_shared/versionControl.ts";
import { getModelForUser } from "../_shared/modelRouter.ts";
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
    const {
      appVersion = APP_VERSION,
      userPlan = "free",
      platform = "web",
      userId,
    } = body;

    // 1. Version validation
    const version = validateVersion(appVersion, platform);

    // 2. Model routing
    const model = getModelForUser(userPlan, userId);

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
        model: {
          assigned: model.internalModel,
          experiment: model.experiment ?? null,
          variant: model.variant ?? null,
        },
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
