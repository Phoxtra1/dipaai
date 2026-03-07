export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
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

const CHAT_URL = "https://api.amineva.com/v1/chat";

/* -----------------------------
   Send Message
-------------------------------- */

export async function sendMessage({
  messages,
  onDelta,
  onDone,
}: {
  messages: { role: "user" | "assistant"; content: string }[];
  onDelta: (text: string) => void;
  onDone: () => void;
}): Promise<void> {

  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
  });

  if (!resp.ok) {
    throw new Error(`Request failed (${resp.status})`);
  }

  const data = await resp.json();

  if (data.reply) {
    onDelta(data.reply);
  }

  onDone();
}
