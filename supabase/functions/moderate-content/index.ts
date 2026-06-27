// ─── Odeneho Content Moderation ───
// Uses the Lovable AI gateway to score a submission against Odeneho's
// curated topic policy. Returns { approved, score (0-100), notes }.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const APPROVAL_THRESHOLD = 65;

const POLICY = `Odeneho is a cultural-intellectual platform focused on:
• African history, civilizations, kingdoms, and heritage
• African philosophy, Ubuntu, Maat, indigenous wisdom
• Black/African storytelling, folklore, griot traditions
• African science, technology, innovation, education
• Pan-African current affairs, journalism, social commentary
• Music, art, poetry, literature with cultural depth
• Animated cartoons that teach culture or history

REJECT: explicit sexual content, graphic violence, hate speech,
political incitement, scams, copyright-infringing reuploads,
clickbait without substance, anything unrelated to the topics above.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { kind = "video", title = "", description = "", category = "" } =
      await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({
          approved: false,
          score: 0,
          notes: "AI moderation key missing — manual review required.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const userPrompt = `Evaluate this ${kind} submission.
Category: ${category}
Title: ${title}
Description: ${description}

Respond with strict JSON only: { "score": <0-100 topic match>, "verdict": "approve" | "reject" | "review", "notes": "<one short sentence>" }.`;

    const resp = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            { role: "system", content: POLICY },
            { role: "user", content: userPrompt },
          ],
        }),
      },
    );

    if (!resp.ok) {
      const text = await resp.text();
      return new Response(
        JSON.stringify({
          approved: false,
          score: 0,
          notes: `AI gateway error: ${resp.status} — manual review queued. ${text.slice(0, 120)}`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const data = await resp.json();
    const raw: string = data?.choices?.[0]?.message?.content ?? "{}";
    const cleaned = raw.replace(/```json|```/g, "").trim();

    let parsed: { score?: number; verdict?: string; notes?: string } = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    }

    const score = Math.max(0, Math.min(100, Number(parsed.score ?? 0)));
    const verdict = (parsed.verdict ?? "review").toLowerCase();
    const approved = verdict === "approve" && score >= APPROVAL_THRESHOLD;

    return new Response(
      JSON.stringify({
        approved,
        score,
        notes:
          parsed.notes ??
          (approved
            ? "On-topic — approved automatically."
            : "Held for admin review."),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({
        approved: false,
        score: 0,
        notes:
          "Moderation error — held for manual review. " +
          (e instanceof Error ? e.message : ""),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
