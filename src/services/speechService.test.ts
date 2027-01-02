import { beforeEach, describe, expect, it, vi } from "vitest";
const session = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: session } } }));
import { cleanSpeechText, speakText, transcribeRecording } from "./speechService";
beforeEach(() => { vi.restoreAllMocks(); session.mockResolvedValue({ data: { session: { access_token: "test-session" } } }); });
describe("Dipa task dictation", () => {
  it("rejects an instant recording before upload", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch");
    await expect(transcribeRecording(new Blob(["short"], { type: "audio/webm" }))).rejects.toThrow("too short");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("returns editable transcript, not an automatically executed task", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ text: "Check the Git status" })));
    await expect(transcribeRecording(new Blob(["a".repeat(2048)], { type: "audio/webm" }))).resolves.toBe("Check the Git status");
  });
  it("does not invent a transcript for silence", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ text: " " })));
    await expect(transcribeRecording(new Blob(["a".repeat(2048)], { type: "audio/webm" }))).rejects.toThrow("No speech");
  });
  it("maps English read-aloud to Ghanaian English", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("audio"));
    vi.stubGlobal("Audio", class { play = vi.fn().mockResolvedValue(undefined); pause = vi.fn(); });
    URL.createObjectURL = vi.fn(() => "blob:test"); URL.revokeObjectURL = vi.fn();
    const playback = await speakText("Welcome to Dipa", "en-GH");
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({ text: "Welcome to Dipa", language: "en-GH" });
    playback.cancel();
  });
  it("removes markdown from spoken passages", () => { expect(cleanSpeechText("**Hello** [Kwame](https://example.com)")).toBe("Hello Kwame"); });
});
