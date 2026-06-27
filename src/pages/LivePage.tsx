import { useState, useEffect } from "react";
import { ArrowLeft, Radio, Clock, Play, Users, Calendar, ExternalLink, MonitorPlay, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LIVE_CONTENT, type LiveStream } from "@/data/liveContent";
import { listApprovedLive } from "@/services/submissionService";
import { GoLiveDialog } from "@/components/live/GoLiveDialog";

import { useNavigate } from "react-router-dom";

interface LivePageProps {
  onBack?: () => void;
}

function getEmbedUrl(stream: LiveStream): string | null {
  if (!stream.embedUrl) return null;
  const url = stream.embedUrl;
  // YouTube
  if (url.includes("youtube.com/watch")) {
    const vid = new URL(url).searchParams.get("v");
    return vid ? `https://www.youtube.com/embed/${vid}?autoplay=1` : null;
  }
  if (url.includes("youtu.be/")) {
    const vid = url.split("youtu.be/")[1]?.split("?")[0];
    return vid ? `https://www.youtube.com/embed/${vid}?autoplay=1` : null;
  }
  if (url.includes("youtube.com/embed")) return url;
  // Twitch
  if (url.includes("twitch.tv/")) {
    const channel = url.split("twitch.tv/")[1]?.split("?")[0]?.split("/")[0];
    return channel ? `https://player.twitch.tv/?channel=${channel}&parent=${window.location.hostname}` : null;
  }
  // Facebook 
  if (url.includes("facebook.com")) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
  }
  return url;
}

function Countdown({ target }: { target: string }) {
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    const update = () => {
      const diff = new Date(target).getTime() - Date.now();
      if (diff <= 0) { setRemaining("Starting soon"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setRemaining(`${d > 0 ? `${d}d ` : ""}${h}h ${m}m`);
    };
    update();
    const i = setInterval(update, 60000);
    return () => clearInterval(i);
  }, [target]);

  return (
    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
      <Clock className="w-3 h-3" /> {remaining}
    </span>
  );
}

function StreamCard({ stream, onJoin }: { stream: LiveStream; onJoin: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden transition-all hover:shadow-md">
      <div className="relative aspect-video bg-muted flex items-center justify-center">
        <div className="w-full h-full bg-gradient-to-br from-muted to-background flex items-center justify-center">
          <Radio className="w-8 h-8 text-muted-foreground/30" />
        </div>
        {stream.status === "live" && (
          <span className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-destructive text-destructive-foreground animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            LIVE
          </span>
        )}
        {stream.viewers && (
          <span className="absolute bottom-2 right-2 flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded bg-black/60 text-white">
            <Users className="w-3 h-3" /> {stream.viewers}
          </span>
        )}
        {stream.platform && (
          <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] rounded bg-black/60 text-white">
            {stream.platform}
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2">{stream.title}</h3>
        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{stream.description}</p>
        <div className="flex items-center justify-between mt-2">
          <p className="text-[10px] text-muted-foreground">Host: {stream.host}</p>
          {stream.status === "upcoming" && stream.scheduledAt && (
            <Countdown target={stream.scheduledAt} />
          )}
        </div>
        {stream.status === "live" && (
          <Button size="sm" className="w-full mt-2 rounded-lg text-xs gap-1" onClick={onJoin}>
            <Play className="w-3 h-3" /> Join Now
          </Button>
        )}
        {stream.status === "past" && (
          <Button size="sm" variant="outline" className="w-full mt-2 rounded-lg text-xs gap-1" onClick={onJoin}>
            <Play className="w-3 h-3" /> Watch Recording
          </Button>
        )}
        {stream.status === "upcoming" && stream.scheduledAt && (
          <Button size="sm" variant="outline" className="w-full mt-2 rounded-lg text-xs gap-1" disabled>
            <Calendar className="w-3 h-3" /> {new Date(stream.scheduledAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
          </Button>
        )}
      </div>
    </div>
  );
}

function StreamPlayer({ stream, onBack }: { stream: LiveStream; onBack: () => void }) {
  const embedUrl = getEmbedUrl(stream);

  return (
    <div className="flex-1 overflow-y-auto chat-scroll">
      <div className="px-4 py-3">
        <button onClick={onBack} className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
          <ArrowLeft className="w-3 h-3" /> Back to Live
        </button>
      </div>

      <div className="aspect-video bg-black mx-4 rounded-xl overflow-hidden">
        {embedUrl ? (
          <iframe
            src={embedUrl}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={stream.title}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <MonitorPlay className="w-12 h-12 text-white/40 mx-auto mb-2" />
              <p className="text-xs text-white/50">Stream player — awaiting content</p>
              {stream.embedUrl && (
                <a href={stream.embedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline">
                  <ExternalLink className="w-3 h-3" /> Open in external player
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-4">
        {stream.status === "live" && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-destructive text-destructive-foreground animate-pulse mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-white" /> LIVE
          </span>
        )}
        <h2 className="text-lg font-bold text-foreground">{stream.title}</h2>
        <p className="text-xs text-muted-foreground mt-1">Hosted by {stream.host}</p>
        <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{stream.description}</p>
      </div>
    </div>
  );
}

export default function LivePage({ onBack }: LivePageProps = {}) {
  const navigate = useNavigate();
  const [selectedStream, setSelectedStream] = useState<LiveStream | null>(null);
  const [goLiveOpen, setGoLiveOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Merge curated + user-approved submissions
  const userStreams: LiveStream[] = listApprovedLive().map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    thumbnail: "",
    status: s.scheduledAt && new Date(s.scheduledAt).getTime() > Date.now() ? "upcoming" : "live",
    scheduledAt: s.scheduledAt,
    host: s.host,
    platform: s.platform,
    embedUrl: s.embedUrl,
  }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {}, [refresh]);

  const all = [...userStreams, ...LIVE_CONTENT];
  const live = all.filter((s) => s.status === "live");
  const upcoming = all.filter((s) => s.status === "upcoming");
  const past = all.filter((s) => s.status === "past");

  if (selectedStream) {
    return (
      <div className="h-full flex flex-col bg-background">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <Button size="icon" variant="ghost" onClick={() => setSelectedStream(null)} className="rounded-xl h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-base font-bold text-foreground">
            {selectedStream.status === "live" ? "🔴 Live Stream" : "📺 Recording"}
          </h1>
        </header>
        <StreamPlayer stream={selectedStream} onBack={() => setSelectedStream(null)} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <Button size="icon" variant="ghost" onClick={() => onBack ? onBack() : navigate(-1)} className="rounded-xl h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base font-bold text-foreground">🔴 Live</h1>
          <p className="text-[10px] text-muted-foreground">Join live storytelling and discussions</p>
        </div>
        <Button size="sm" onClick={() => setGoLiveOpen(true)} className="rounded-lg text-xs h-8 gap-1.5" title="Stream live with your own tools">
          <Plus className="w-3.5 h-3.5" /> Go Live
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto chat-scroll px-4 py-4 space-y-6">
        <div className="flex items-start gap-2 rounded-lg border border-border/50 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
          <span>Stream from YouTube, Twitch, or Facebook Live. Paste your public stream URL — Odeneho AI screens topics, then publishes approved streams instantly.</span>
        </div>

        {/* Live Now */}
        {live.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              Live Now
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {live.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => setSelectedStream(s)} />)}
            </div>
          </section>
        )}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-primary" />
              Upcoming Sessions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upcoming.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => setSelectedStream(s)} />)}
            </div>
          </section>
        )}

        {/* Past */}
        {past.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-muted-foreground" />
              Past Streams
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {past.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => setSelectedStream(s)} />)}
            </div>
          </section>
        )}

        {/* Empty state */}
        {live.length === 0 && upcoming.length === 0 && past.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-16 text-center">
            <div>
              <Radio className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No live sessions available at the moment</p>
              <p className="text-xs text-muted-foreground mt-1">Be the first — tap “Go Live” to stream.</p>
            </div>
          </div>
        )}
      </div>

      <GoLiveDialog
        open={goLiveOpen}
        onClose={() => setGoLiveOpen(false)}
        onSubmitted={() => setRefresh((n) => n + 1)}
      />
    </div>
  );
}
