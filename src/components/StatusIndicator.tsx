import { useEffect, useState } from "react";
import { Wifi, WifiOff, Zap } from "lucide-react";

type Status = "checking" | "ok" | "error";

export function StatusIndicator() {
  const [status, setStatus] = useState<Status>("checking");
  const [provider, setProvider] = useState<string>("");

  useEffect(() => {
    const check = async () => {
      try {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
        const resp = await fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        });
        if (resp.ok) {
          const data = await resp.json();
          setStatus(data.status === "ok" ? "ok" : "error");
          setProvider(data.provider === "openai" ? "OpenAI" : "Lovable SI");
        } else {
          setStatus("error");
        }
      } catch {
        setStatus("error");
      }
    };

    check();
    const interval = setInterval(check, 60_000);
    return () => clearInterval(interval);
  }, []);

  if (status === "checking") return null;

  return (
    <div className="flex items-center gap-1.5" title={
      status === "ok" ? `Connected via ${provider}` : "Service unavailable"
    }>
      {status === "ok" ? (
        <>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-[10px] text-muted-foreground hidden sm:inline">{provider}</span>
        </>
      ) : (
        <>
          <span className="relative flex h-2 w-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive" />
          </span>
          <span className="text-[10px] text-destructive hidden sm:inline">Offline</span>
        </>
      )}
    </div>
  );
}
