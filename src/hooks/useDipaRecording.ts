import { useEffect, useRef, useState } from "react";
import { transcribeRecording } from "@/services/speechService";

/** Record only after a user gesture; never start the microphone on page load. */
export function useDipaRecording(onText: (text: string) => void) {
  const [state, setState] = useState<"ready" | "starting" | "recording" | "transcribing" | "error">("ready");
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const busy = useRef(false);
  const result = useRef(onText);
  result.current = onText;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  const toggle = async () => {
    if (recorder.current?.state === "recording") { recorder.current.stop(); return; }
    if (busy.current) return;
    busy.current = true;
    setError("");
    setState("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("Recording needs a supported browser and a secure HTTPS connection.");
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { media.getTracks().forEach((track) => track.stop()); busy.current = false; return; }
      stream.current = media;
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((type) => MediaRecorder.isTypeSupported(type));
      const take = new MediaRecorder(media, mimeType ? { mimeType } : undefined);
      recorder.current = take;
      const chunks: Blob[] = [];
      take.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      take.onstart = () => { if (mounted.current) setState("recording"); };
      take.onerror = () => {
        media.getTracks().forEach((track) => track.stop());
        busy.current = false;
        if (mounted.current) { setError("Recording stopped unexpectedly. Please try again."); setState("error"); }
      };
      take.onstop = async () => {
        media.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        if (!mounted.current) { busy.current = false; return; }
        setState("transcribing");
        try {
          const text = await transcribeRecording(new Blob(chunks, { type: take.mimeType || "audio/webm" }));
          if (mounted.current) { result.current(text); setState("ready"); }
        } catch (caught) {
          if (mounted.current) { setError(caught instanceof Error ? caught.message : "Could not transcribe this recording."); setState("error"); }
        } finally { busy.current = false; }
      };
      take.start(1000);
    } catch (caught) {
      stream.current?.getTracks().forEach((track) => track.stop());
      busy.current = false;
      // DOMException is not guaranteed to extend Error in every browser or test runtime.
      const details = caught && typeof caught === "object" ? caught as { name?: unknown; message?: unknown } : {};
      const name = typeof details.name === "string" ? details.name : "";
      const message = typeof details.message === "string" ? details.message : "Could not start recording.";
      setError(name === "NotAllowedError" || name === "PermissionDeniedError" ? "Microphone permission denied. Allow microphone access in your browser and try again." : name === "NotFoundError" ? "No microphone found. Connect a microphone and try again." : message);
      setState("error");
    }
  };
  return {
    toggle,
    isRecording: state === "recording",
    isBusy: state === "starting" || state === "transcribing",
    status: state === "error" ? error : state === "recording" ? "Recording… Stop when you finish; review the text before sending." : state === "starting" ? "Waiting for microphone permission…" : state === "transcribing" ? "Transcribing your task…" : "Microphone ready · record a task, then review and send.",
  };
}
