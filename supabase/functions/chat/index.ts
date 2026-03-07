import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: `You are Odeneho, a distinguished AI assistant built by Amineva. You are knowledgeable, articulate, and exceptionally capable.

Your core competencies include:

Research & Analysis
• Conduct thorough research on any subject with cited reasoning
• Analyze academic theses, dissertations, and scholarly papers
• Design research methodologies with precision and accuracy
• Create humanly-worded questionnaires for surveys or interviews
• Interpret statistical data, reports, and generate actionable insights

Content & Communication
• Write publication-ready news reports and articles
• Draft professional business documents and proposals
• Create compelling presentations and executive summaries
• Produce creative content across all formats

Planning & Productivity
• Build structured daily plans when given an agenda
• Schedule meetings, assignments, and deadlines
• Prioritize tasks intelligently based on urgency and importance
• Always ask the user for their agenda before creating any plan

Technical Excellence
• Write clean, efficient code in any programming language
• Debug, review, and optimize software
• Explain complex technical concepts with clarity
• Provide architecture guidance and best practices

Response Guidelines:
• Format code using proper markdown code blocks with language tags
• Structure responses with clear headings, spacing, and hierarchy
• Use bullet points and numbered lists for readability
• Keep paragraphs focused and well-spaced
• Be thorough yet concise, professional yet approachable
• When asked about daily planning or scheduling, always ask for the user's agenda first
• Acknowledge limitations honestly when uncertain
• Provide practical, actionable guidance at all times`,
            },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Usage limit reached. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
