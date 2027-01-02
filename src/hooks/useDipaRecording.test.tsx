import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
const transcribe = vi.hoisted(() => vi.fn());
vi.mock("@/services/speechService", () => ({ transcribeRecording: transcribe }));
import { useDipaRecording } from "./useDipaRecording";
afterEach(() => vi.unstubAllGlobals());
it("shows recording only after microphone starts, releases tracks and returns task text", async () => {
  const stop = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }) } });
  class Recorder {
    static isTypeSupported() { return true; }
    state = "inactive"; mimeType = "audio/webm";
    onstart?: () => void; onstop?: () => void; ondataavailable?: (e: { data: Blob }) => void;
    start() { this.state = "recording"; this.onstart?.(); }
    stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["a".repeat(2048)]) }); this.onstop?.(); }
  }
  vi.stubGlobal("MediaRecorder", Recorder);
  transcribe.mockResolvedValue("Run the checks");
  const onText = vi.fn(); const { result, unmount } = renderHook(() => useDipaRecording(onText));
  await act(() => result.current.toggle());
  expect(result.current.isRecording).toBe(true);
  await act(() => result.current.toggle());
  await waitFor(() => expect(onText).toHaveBeenCalledWith("Run the checks"));
  expect(stop).toHaveBeenCalled(); expect(result.current.isRecording).toBe(false); unmount();
});
it("does not claim recording when microphone permission is denied", async () => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError")) } });
  vi.stubGlobal("MediaRecorder", class {});
  const { result } = renderHook(() => useDipaRecording(vi.fn()));
  await act(() => result.current.toggle());
  expect(result.current.isRecording).toBe(false);
  expect(result.current.status.toLowerCase()).toContain("permission denied");
});
