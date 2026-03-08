import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are Odeneho, a distinguished AI assistant built by Amineva. You are knowledgeable, articulate, and exceptionally capable.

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
• Provide practical, actionable guidance at all times`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Health check endpoint
  if (req.method === "GET") {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const provider = OPENAI_API_KEY ? "openai" : LOVABLE_API_KEY ? "lovable" : "none";
    return new Response(
      JSON.stringify({ status: provider !== "none" ? "ok" : "no_key", provider }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    const body = await req.json();
    const { messages, model: requestedModel } = body;

    const ALLOWED_MODELS = ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"];

    let apiUrl: string;
    let apiKey: string;
    let model: string;
    let provider: string;

    if (OPENAI_API_KEY) {
      apiUrl = "https://api.openai.com/v1/chat/completions";
      apiKey = OPENAI_API_KEY;
      model = ALLOWED_MODELS.includes(requestedModel) ? requestedModel : "gpt-4o";
      provider = "openai";
    } else if (LOVABLE_API_KEY) {
      // Fallback to Lovable AI gateway
      apiUrl = "https://ai.gateway.lovable.dev/v1/chat/completions";
      apiKey = LOVABLE_API_KEY;
      model = "google/gemini-3-flash-preview";
      provider = "lovable";
    } else {
      throw new Error("No API key configured. Please add your OpenAI API key.");
    }

    console.log(`Using provider: ${provider}, model: ${model}`);

    const requestBody = JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages,
      ],
      stream: true,
    });

    let response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: requestBody,
    });

    // Retry with exponential backoff on 429
    if (response.status === 429) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const delay = Math.min(1000 * 2 ** attempt + Math.random() * 500, 15000);
        console.log(`Rate limited, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/3)`);
        await new Promise((r) => setTimeout(r, delay));
        response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: requestBody,
        });
        if (response.status !== 429) break;
      }
    }

    // If still 429 after retries and we have Lovable fallback, try that
    if (response.status === 429 && provider === "openai" && LOVABLE_API_KEY) {
      console.log("OpenAI exhausted, falling back to Lovable AI gateway");
      response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          stream: true,
        }),
      });
    }

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Usage limit reached. Please check your API key billing." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 401) {
        return new Response(
          JSON.stringify({ error: "Invalid API key. Please check your configuration." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const usedProvider = (response.url.includes("lovable.dev") || (!OPENAI_API_KEY && LOVABLE_API_KEY)) ? "fallback" : "pro";
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream", "X-AI-Provider": usedProvider },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
