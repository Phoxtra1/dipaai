/** Consume the app's chat SSE protocol without treating a failed or truncated stream as success. */
export async function consumeCloudStream(response: Response, onFrame: (frame: Record<string, unknown>) => void): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Dipa did not return a response stream.");
  const decoder = new TextDecoder();
  let buffer = "";
  let complete = false;
  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (payload === "[DONE]") { complete = true; return; }
    let frame: Record<string, unknown>;
    try { frame = JSON.parse(payload); } catch { throw new Error("Dipa returned an unreadable response stream."); }
    if (frame.error) {
      const error = frame.error;
      const message = typeof error === "object" && error !== null && "message" in error ? String(error.message) : String(error);
      throw new Error(message || "Dipa could not complete this response.");
    }
    onFrame(frame);
  };
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) { buffer += decoder.decode(); break; }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      lines.forEach(processLine);
    }
    if (buffer.trim()) processLine(buffer);
    if (!complete) throw new Error("Dipa’s response ended before completion. Your message is preserved; please try again when ready.");
  } finally { reader.releaseLock(); }
}