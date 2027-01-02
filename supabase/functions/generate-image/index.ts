import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { generateImage, GatewayError } from "npm:@lovable.dev/ai-gateway@0.4.1";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { gatewayFailure } from "../_shared/gatewayFailure.ts";
import { KILL_SWITCH } from "../_shared/systemConfig.ts";

const BodySchema = z.object({ prompt: z.string().trim().min(1).max(8000) });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Please sign in to create images." }, 401);
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error } = await client.auth.getUser();
    if (error || !auth.user) return json({ error: "Your session is invalid or has expired." }, 401);
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Enter a prompt between 1 and 8,000 characters." }, 400);
    if (KILL_SWITCH.aiSystemDisabled || KILL_SWITCH.disabledFeatures.includes("imageGeneration")) return json({ error: "Image creation is temporarily unavailable." }, 503);
    const data = await generateImage({ model: "google/gemini-3.1-flash-image", prompt: parsed.data.prompt });
    const image = data.data[0];
    const imageUrl = image?.url || (image?.b64_json ? `data:image/png;base64,${image.b64_json}` : undefined);
    if (!imageUrl) return json({ error: "Dipa did not return an image." }, 502);
    return json({ imageUrl });
  } catch (e) {
    if (e instanceof GatewayError) console.error("Image gateway failure", e.toJSON());
    const failure = gatewayFailure(e);
    return json({ error: failure.message }, failure.status);
  }
});
