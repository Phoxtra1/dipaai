import { useState, useEffect } from "react";
import { ArrowLeft, Radio, Clock, Play, Users, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LIVE_CONTENT, type LiveStream } from "@/data/liveContent";

interface LivePageProps {
  onBack: () => void;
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

export default function LivePage({ onBack }: LivePageProps) {
  const live = LIVE_CONTENT.filter((s) => s.status === "live");
  const upcoming = LIVE_CONTENT.filter((s) => s.status === "upcoming");
  const past = LIVE_CONTENT.filter((s) => s.status === "past");

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <Button size="icon" variant="ghost" onClick={onBack} className="rounded-xl h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-base font-bold text-foreground">🔴 Live</h1>
          <p className="text-[10px] text-muted-foreground">Join live storytelling and discussions</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto chat-scroll px-4 py-4 space-y-6">
        {/* Live Now */}
        {live.length > 0 ? (
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              Live Now
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {live.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => {}} />)}
            </div>
          </section>
        ) : null}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-primary" />
              Upcoming Sessions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upcoming.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => {}} />)}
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
              {past.map((s) => <StreamCard key={s.id} stream={s} onJoin={() => {}} />)}
            </div>
          </section>
        )}

        {/* Empty state */}
        {live.length === 0 && upcoming.length === 0 && past.length === 0 && (
          <div className="flex-1 flex items-center justify-center py-16 text-center">
            <div>
              <Radio className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No live sessions available at the moment</p>
              <p className="text-xs text-muted-foreground mt-1">Check back soon for upcoming sessions</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
