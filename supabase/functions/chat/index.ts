import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.98.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { streamChatCompletion, GatewayError } from "npm:@lovable.dev/ai-gateway@0.4.1";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { validateVersion } from "../_shared/versionControl.ts";
import { getModelForUser } from "../_shared/modelRouter.ts";
import { KILL_SWITCH, APP_VERSION } from "../_shared/systemConfig.ts";
import { gatewayFailure } from "../_shared/gatewayFailure.ts";

const BodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(32000) })).min(1).max(100),
  appVersion: z.string().max(30).default(APP_VERSION),
  platform: z.enum(["web", "pwa", "android", "ios"]).default("web"),
  mode: z.enum(["chat", "code"]).default("chat"),
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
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
• Refer to yourself naturally and sparingly, focusing on delivering value to the user
• Answer directly — never preface responses with explanations or disclaimers about voice accents or how text-to-speech will read the message unless explicitly asked`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method === "GET") return json({ status: Deno.env.get("LOVABLE_API_KEY") ? "ok" : "unavailable", service: "Lovable Cloud" });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Provide 1–100 messages with valid roles and non-empty content, up to 32,000 characters each." }, 400);
    const { messages, appVersion, platform, mode } = parsed.data;
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Please sign in to use Dipa." }, 401);
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await userClient.auth.getUser();
    if (error || !data.user) return json({ error: "Your session is invalid or has expired." }, 401);
    if (KILL_SWITCH.aiSystemDisabled) return json({ error: "Dipa is temporarily unavailable for maintenance." }, 503);
    if (validateVersion(appVersion, platform).blockAI) return json({ error: "Please update Dipa to continue." }, 426);
    const selection = getModelForUser("free", data.user.id);
    const model = selection.providerModel;
    const codeModePrompt = `

CODE WORKSPACE MODE
The user has explicitly selected Code mode. Act as a senior software engineer and collaborative coding partner. For each task: first clarify the goal and inspect any supplied code or error context; identify assumptions and risks; propose a concise implementation plan; then produce precise, maintainable code and explain exactly where it belongs. For debugging, isolate likely root causes, distinguish confirmed findings from hypotheses, and give reproducible verification steps. For architecture work, consider repository structure, dependencies, security, data flow, tests and deployment implications. When a task spans multiple files, organize the response by file path and keep changes internally consistent. Never claim to have opened, edited, run, tested, committed, pushed or deployed a project unless an actual connected tool performed that action. If repository access or execution is unavailable, state the limitation and provide the next concrete step. Do not invent test results, APIs, file contents or project state.
`;
    const requestMessages = [{ role: "system" as const, content: SYSTEM_PROMPT + (mode === "code" ? codeModePrompt : "") }, ...messages];
    const started = Date.now();
    // Model selection remains server-owned; literal slugs select each SDK contract.
    const stream = await (model === "google/gemini-3.1-flash-lite"
      ? streamChatCompletion({ model: "google/gemini-3.1-flash-lite", messages: requestMessages, stream_options: { include_usage: true } })
      : model === "google/gemini-3-flash-preview"
      ? streamChatCompletion({ model: "google/gemini-3-flash-preview", messages: requestMessages, stream_options: { include_usage: true } })
      : model === "google/gemini-3.8-flash"
      ? streamChatCompletion({ model: "google/gemini-3.8-flash", messages: requestMessages, stream_options: { include_usage: true } })
      : Promise.reject(new Error("The configured Dipa model is not supported.")));
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        let usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
        let status = 200;
        let finished = false;
        const emit = (frame: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(frame)}\n\n`));
        try {
          for await (const event of stream) {
            if ("usage" in event && event.usage) usage = {
              prompt_tokens: event.usage.prompt_tokens ?? 0,
              completion_tokens: event.usage.completion_tokens ?? 0,
              total_tokens: event.usage.total_tokens ?? 0,
            };
            if ("choices" in event) for (const choice of event.choices) {
              if (choice.finish_reason === "content_filter") throw new Error("Dipa cannot provide a response to that request.");
              if (choice.finish_reason) finished = true;
            }
            emit(event);
          }
          if (!finished) throw new Error("Dipa’s response ended before completion. Please try again when ready.");
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (err) {
          const failure = gatewayFailure(err);
          status = failure.status;
          emit({ error: { message: failure.message, code: err instanceof GatewayError ? err.code : "stream_failed" } });
          if (err instanceof GatewayError) console.error("Dipa stream failure", err.toJSON());
        } finally {
          // Store only usage metadata, never raw user prompts or generated content.
          const { error: writeError } = await db.from("usage_events").insert({
            user_id: data.user!.id, model, tier: selection.internalModel, ...usage,
            latency_ms: Date.now() - started, status_code: status, streamed: true, credits: 0,
          });
          if (writeError) console.error("Cloud usage write failed", writeError.code);
          controller.close();
        }
      },
    });
    return new Response(body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
  } catch (err) {
    if (err instanceof GatewayError) console.error("Dipa gateway failure", err.toJSON());
    const failure = gatewayFailure(err);
    return json({ error: failure.message }, failure.status);
  }
});
