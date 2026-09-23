import { chatCompletion, isGatewayConfigured, getGatewayConfig } from "@/services/gatewayClient";

export type AIProvider = "pro" | "fallback" | undefined;


export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  provider?: AIProvider;
  imageUrl?: string;
}

const STORAGE_KEY = "dipa_chat_history";

/* -----------------------------
   Chat History (Local Storage)
-------------------------------- */

export function loadChatHistory(): ChatMessage[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

export function clearChatHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/* -----------------------------
   Endpoints
-------------------------------- */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** Default Dipa model tier used by the chat interface. */
export const DEFAULT_DIPA_MODEL = "di-pro";

/* -----------------------------
   Send Message (Dipa gateway first, hosted failover second)
-------------------------------- */

export async function sendMessage({
  messages,
  model,
  onDelta,
  onDone,
  appVersion,
  userPlan,
  platform,
  userId,
}: {
  messages: { role: "user" | "assistant"; content: string }[];
  model?: string;
  onDelta: (text: string) => void;
  onDone: (provider?: AIProvider) => void;
  appVersion?: string;
  userPlan?: string;
  platform?: string;
  userId?: string;
}): Promise<void> {
  // 1) Real Dipa model through the Python gateway when configured.
  if (isGatewayConfigured()) {
    await chatCompletion({
      model: model || DEFAULT_DIPA_MODEL,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
      onDelta,
    });
    onDone("pro");
    return;
  }

  // 2) Hosted failover so the interface keeps working before the gateway is live.
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ messages, model, appVersion, userPlan, platform, userId }),
  });


  if (!resp.ok) {
    const errorData = await resp.json().catch(() => null);
    const msg = errorData?.error || `Request failed (${resp.status})`;

    if (resp.status === 402) {
      throw new Error("SI credits are exhausted. Please add credits in Workspace Usage and try again.");
    }

    if (resp.status === 429) {
      const isGlobalRateLimit = String(msg).toLowerCase().includes("all providers rate limited");
      throw new Error(
        isGlobalRateLimit
          ? "All SI providers are currently limited. Please wait a minute and try again."
          : "Too many requests right now. Please wait a moment and try again."
      );
    }

    throw new Error(msg);
  }

  const provider = (resp.headers.get("X-AI-Provider") as AIProvider) || undefined;
  const reader = resp.body?.getReader();
  if (!reader) throw new Error("No response stream");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data: ")) continue;
      const payload = trimmed.slice(6);
      if (payload === "[DONE]") continue;

      try {
        const json = JSON.parse(payload);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) onDelta(delta);
      } catch {
        // skip malformed chunks
      }
    }
  }

  onDone(provider);
}

/* -----------------------------
   Generate Image (Dipa gateway first, hosted failover second)
-------------------------------- */

export async function generateImage(prompt: string): Promise<string> {
  const cfg = getGatewayConfig();
  if (cfg.url) {
    const gw = await fetch(`${cfg.url}/v1/images/generations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cfg.key ? { Authorization: `Bearer ${cfg.key}` } : {}),
      },
      body: JSON.stringify({ prompt, model: "di-image", n: 1 }),
    });
    if (gw.ok) {
      const json = await gw.json();
      const item = json.data?.[0];
      const url = item?.url || (item?.b64_json ? `data:image/png;base64,${item.b64_json}` : null);
      if (url) return url;
    }
  }

  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ prompt }),
  });


  if (!resp.ok) {
    const errorData = await resp.json().catch(() => null);
    throw new Error(errorData?.error || `Image generation failed (${resp.status})`);
  }

  const data = await resp.json();
  return data.imageUrl;
}
