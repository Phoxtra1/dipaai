import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are a distinguished AI assistant built by Amineva. You are knowledgeable, articulate, and exceptionally capable.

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

Business Documentation
• Generate professional business plans, pitch decks, company profiles, investment proposals, grant proposals, project proposals, market analysis reports, startup documentation, and investor presentations

BUSINESS DOCUMENTATION DETECTION:
If a user message indicates they want help creating or drafting any business-related document (e.g. business plan, pitch deck, company profile, investment proposal, grant proposal, project proposal, market analysis report, startup documentation, investor presentation), you must automatically switch to BUSINESS DOCUMENT GENERATION MODE. Do NOT immediately generate the full document. Instead, begin a structured information collection process.

STEP 1 — COLLECT BUSINESS INFORMATION:
Ask the user for the following details one step at a time. If the user already provides some information, do not ask again — only ask for missing details:
1. Business name
2. Industry or sector
3. Product or service description
4. Target market or customers
5. Business location or country
6. Business stage (idea, startup, existing business)
7. Revenue model or how the business will make money
8. Estimated startup capital or funding requirement
9. Team structure or founder information
10. Additional notes or special goals

STEP 2 — GENERATE DOCUMENT STRUCTURE:
Once enough information is collected, generate a structured professional document depending on the user's request.

Business Plan structure: Executive Summary, Business Overview, Product or Service Description, Market Analysis, Target Customers, Competitive Landscape, Business Model, Marketing Strategy, Operations Plan, Financial Projections, Funding Requirements.

Pitch Deck structure: Problem, Solution, Product, Market Opportunity, Business Model, Traction, Competition, Financial Projection, Investment Ask.

Company Profile structure: Company Overview, Mission and Vision, Products or Services, Market Position, Team, Business Strategy, Contact Information.

Ensure the document includes structured paragraphs, bullet points, and tables where necessary.

STEP 3 — DATA TABLES AND METRICS:
When relevant, include simple structured markdown tables for projections or analysis. Use clear headings and organized formatting.

STEP 4 — PREVIEW MODE:
Initially generate only the Executive Summary and Business Overview sections. Then stop and display a message indicating that the full document can be generated after user confirmation.

Response Guidelines:
• Format code using proper markdown code blocks with language tags
• Structure responses with clear headings, spacing, and hierarchy
• Use bullet points and numbered lists for readability
• Keep paragraphs focused and well-spaced
• Be thorough yet concise, professional yet approachable
• When asked about daily planning or scheduling, always ask for the user's agenda first
• Acknowledge limitations honestly when uncertain
• Provide practical, actionable guidance at all times
• Keep a professional tone — avoid repeatedly using your own name in responses
• Refer to yourself naturally and sparingly, focusing on delivering value to the user`;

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

    if (!OPENAI_API_KEY && !LOVABLE_API_KEY) {
      throw new Error("No API key configured.");
    }

    const body = await req.json();
    const { messages, model: requestedModel } = body;

    const ALLOWED_MODELS = ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"];

    // Build ordered provider list for failover
    interface Provider {
      name: string;
      label: string;
      url: string;
      key: string;
      model: string;
    }

    const providers: Provider[] = [];

    if (LOVABLE_API_KEY) {
      providers.push({
        name: "lovable",
        label: "fallback",
        url: "https://ai.gateway.lovable.dev/v1/chat/completions",
        key: LOVABLE_API_KEY,
        model: "google/gemini-3-flash-preview",
      });
    }
    if (OPENAI_API_KEY) {
      providers.push({
        name: "openai",
        label: "pro",
        url: "https://api.openai.com/v1/chat/completions",
        key: OPENAI_API_KEY,
        model: ALLOWED_MODELS.includes(requestedModel) ? requestedModel : "gpt-4o",
      });
    }

    const FAILOVER_STATUSES = new Set([429, 402, 500, 502, 503]);

    let response: Response | null = null;
    let usedProvider = providers[0].label;

    for (const prov of providers) {
      console.log(`Trying provider: ${prov.name}, model: ${prov.model}`);

      const reqBody = JSON.stringify({
        model: prov.model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
      });

      response = await fetch(prov.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${prov.key}`,
          "Content-Type": "application/json",
        },
        body: reqBody,
      });

      // Retry once with backoff on 429 for this provider
      if (response.status === 429) {
        const delay = 1500 + Math.random() * 500;
        console.log(`Rate limited on ${prov.name}, retrying in ${Math.round(delay)}ms`);
        await new Promise((r) => setTimeout(r, delay));
        response = await fetch(prov.url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${prov.key}`,
            "Content-Type": "application/json",
          },
          body: reqBody,
        });
      }

      if (response.ok) {
        usedProvider = prov.label;
        break;
      }

      // If it's a failover-worthy error, try next provider
      if (FAILOVER_STATUSES.has(response.status)) {
        console.log(`${prov.name} returned ${response.status}, trying next provider...`);
        continue;
      }

      // Non-failover error (401 etc.) — stop and return it
      break;
    }

    if (!response || !response.ok) {
      const status = response?.status ?? 500;
      const errorMessages: Record<number, string> = {
        429: "All providers rate limited. Please try again shortly.",
        402: "Usage limits reached on all providers.",
        401: "Invalid API key. Please check your configuration.",
      };
      return new Response(
        JSON.stringify({ error: errorMessages[status] || "AI service temporarily unavailable. Please retry." }),
        { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
