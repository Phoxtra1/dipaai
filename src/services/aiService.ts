export type AIProvider = "pro" | "fallback" | undefined;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  provider?: AIProvider;
  imageUrl?: string;
}

const STORAGE_KEY = "odeneho_chat_history";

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
   API Endpoint
-------------------------------- */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/* -----------------------------
   Send Message (streaming via Edge Function)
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
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ messages, appVersion, userPlan, platform, userId }),
  });

  if (!resp.ok) {
    const errorData = await resp.json().catch(() => null);
    const msg = errorData?.error || `Request failed (${resp.status})`;

    if (resp.status === 402) {
      throw new Error("AI credits are exhausted. Please add credits in Workspace Usage and try again.");
    }

    if (resp.status === 429) {
      const isGlobalRateLimit = String(msg).toLowerCase().includes("all providers rate limited");
      throw new Error(
        isGlobalRateLimit
          ? "All AI providers are currently limited. Please wait a minute and try again."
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
   Generate Image (via Edge Function)
-------------------------------- */

export async function generateImage(prompt: string): Promise<string> {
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
