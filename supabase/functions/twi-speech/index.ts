import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const KHAYA_TRANSLATE_URL = "https://api.khaya.ai/translate/v1/translate";
const KHAYA_TTS_URL = "https://api.khaya.ai/tts/v1/synthesize";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method === "GET") {
    const configured = Boolean(Deno.env.get("KHAYA_API_KEY"));
    return new Response(JSON.stringify({ status: configured ? "ok" : "unconfigured" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const KHAYA_API_KEY = Deno.env.get("KHAYA_API_KEY");
  if (!KHAYA_API_KEY) {
    return new Response(
      JSON.stringify({ error: "KHAYA_API_KEY is not configured on the server." }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const body = await req.json();
    const { action, text, source_language = "eng", target_language = "twi", language = "twi", speaker_id = "female", format = "mp3" } = body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return new Response(JSON.stringify({ error: "Missing text." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "translate") {
      const resp = await fetch(KHAYA_TRANSLATE_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${KHAYA_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text.trim().slice(0, 1200),
          source_language,
          target_language,
        }),
      });

      const payload = await resp.text();
      return new Response(payload, {
        status: resp.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "synthesize") {
      const allowedLang = language === "atw" ? "atw" : "twi";
      const allowedSpeaker =
        speaker_id === "male_low" || speaker_id === "male_high" ? speaker_id : "female";
      const allowedFormat = format === "wav" || format === "ogg" ? format : "mp3";

      const resp = await fetch(KHAYA_TTS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${KHAYA_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text.trim().slice(0, 1200),
          language: allowedLang,
          speaker_id: allowedSpeaker,
          format: allowedFormat,
          stream: false,
        }),
      });

      if (!resp.ok) {
        const errBody = await resp.text();
        return new Response(errBody, {
          status: resp.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const contentType =
        allowedFormat === "wav"
          ? "audio/wav"
          : allowedFormat === "ogg"
          ? "audio/ogg"
          : "audio/mpeg";

      return new Response(resp.body, {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": contentType },
      });
    }

    return new Response(
      JSON.stringify({ error: "Unsupported action. Use 'translate' or 'synthesize'." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Twi service error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
