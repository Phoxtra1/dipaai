import { useEffect, useState } from "react";
import { ArrowLeft, Play, Pause, Lock, Film, Clock, Maximize, Volume2, VolumeX, Upload, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STORYTELLING_CONTENT, type StoryVideo } from "@/data/storytellingContent";
import { listApprovedVideos } from "@/services/submissionService";
import { VideoUploadDialog } from "@/components/storytelling/VideoUploadDialog";

import { useNavigate } from "react-router-dom";

interface StorytellingPageProps {
  onBack?: () => void;
}

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "history", label: "History" },
  { id: "philosophy", label: "Philosophy" },
  { id: "fiction", label: "Fiction" },
  { id: "narratives", label: "Narratives" },
  { id: "cartoons", label: "Cartoons" },
];

function VideoCard({ video, onClick }: { video: StoryVideo; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group text-left rounded-xl border border-border bg-card overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-primary/30 hover:-translate-y-0.5">
      <div className="relative aspect-video bg-muted overflow-hidden">
        {video.thumbnail ? (
          <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-900/30 to-primary/20">
            <Film className="w-10 h-10 text-primary/30" />
          </div>
        )}
        {video.isPremium && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
        )}
        {!video.isPremium && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
            <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 text-primary-foreground ml-0.5" />
            </div>
          </div>
        )}
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 text-[10px] font-mono rounded bg-black/70 text-white">
          {video.duration}
        </span>
        {video.isPremium && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white">
            PREMIUM
          </span>
        )}
      </div>
      <div className="p-3">
        <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{video.category}</span>
        <h3 className="text-sm font-semibold text-foreground mt-0.5 line-clamp-2 leading-tight">{video.title}</h3>
        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{video.description}</p>
      </div>
    </button>
  );
}

function VideoPlayer({ video, onBack }: { video: StoryVideo; onBack: () => void }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const related = STORYTELLING_CONTENT.filter((v) => v.category === video.category && v.id !== video.id).slice(0, 3);

  const handleFullscreen = () => {
    const el = document.getElementById("odeneho-player");
    if (el) {
      if (el.requestFullscreen) el.requestFullscreen();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto chat-scroll">
      <div className="px-4 py-3">
        <button onClick={onBack} className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
          <ArrowLeft className="w-3 h-3" /> Back to stories
        </button>
      </div>
      {/* Player area */}
      <div id="odeneho-player" className="relative aspect-video bg-black mx-4 rounded-xl overflow-hidden group">
        {video.videoUrl ? (
          <video
            src={video.videoUrl}
            controls
            autoPlay
            className="w-full h-full object-contain"
          />
        ) : (
          <>
            {video.thumbnail ? (
              <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-black to-gray-900" />
            )}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center shadow-2xl hover:bg-primary transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 text-primary-foreground" />
                ) : (
                  <Play className="w-7 h-7 text-primary-foreground ml-1" />
                )}
              </button>
            </div>
            {/* Controls bar */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-4 py-3 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="flex items-center gap-2">
                <button onClick={() => setIsPlaying(!isPlaying)} className="text-white hover:text-primary transition-colors">
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button onClick={() => setIsMuted(!isMuted)} className="text-white hover:text-primary transition-colors">
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <span className="text-[10px] text-white/70 font-mono">{video.duration}</span>
              </div>
              <button onClick={handleFullscreen} className="text-white hover:text-primary transition-colors">
                <Maximize className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>
      <div className="px-4 py-4">
        <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{video.category}</span>
        <h2 className="text-lg font-bold text-foreground mt-1">{video.title}</h2>
        <div className="flex items-center gap-2 mt-1">
          <Clock className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{video.duration}</span>
        </div>
        <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{video.description}</p>
        <p className="text-xs text-muted-foreground/60 mt-2 italic">Video content coming soon — curated narratives only</p>
      </div>
      {related.length > 0 && (
        <div className="px-4 pb-6">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-primary" />
            Related Stories
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((v) => (
              <VideoCard key={v.id} video={v} onClick={() => {}} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StorytellingPage({ onBack }: StorytellingPageProps = {}) {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState("all");
  const [selectedVideo, setSelectedVideo] = useState<StoryVideo | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Merge curated catalog with user-approved submissions
  const userVideos: StoryVideo[] = listApprovedVideos().map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    thumbnail: s.thumbnailUrl ?? "",
    duration: s.durationSeconds ? `${Math.floor(s.durationSeconds / 60)}:${String(s.durationSeconds % 60).padStart(2, "0")}` : "—",
    category: s.category,
    isPremium: false,
    videoUrl: s.videoUrl,
  }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { /* re-evaluate when refresh changes */ }, [refresh]);

  const allVideos = [...userVideos, ...STORYTELLING_CONTENT];

  const filtered = activeCat === "all"
    ? allVideos
    : allVideos.filter((v) => v.category === activeCat);

  // Featured video (first non-premium)
  const featured = allVideos.find((v) => !v.isPremium);

  if (selectedVideo && !selectedVideo.isPremium) {
    return (
      <div className="h-full flex flex-col bg-background">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <Button size="icon" variant="ghost" onClick={() => setSelectedVideo(null)} className="rounded-xl h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-base font-bold text-foreground">🎬 Now Playing</h1>
        </header>
        <VideoPlayer video={selectedVideo} onBack={() => setSelectedVideo(null)} />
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
          <h1 className="text-base font-bold text-foreground">🎬 Storytelling</h1>
          <p className="text-[10px] text-muted-foreground">Watch curated narratives, history, and philosophical stories</p>
        </div>
        <Button
          size="sm"
          onClick={() => setUploadOpen(true)}
          className="rounded-lg text-xs h-8 gap-1.5"
          title="Upload a video — reviewed by Odeneho AI"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto chat-scroll">
        {/* Featured banner */}
        {featured && activeCat === "all" && (
          <button
            onClick={() => !featured.isPremium && setSelectedVideo(featured)}
            className="relative w-full aspect-[21/9] overflow-hidden group"
          >
            {featured.thumbnail ? (
              <img src={featured.thumbnail} alt={featured.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-amber-900/40 to-primary/20" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 p-4">
              <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{featured.category}</span>
              <h2 className="text-lg font-bold text-white mt-0.5">{featured.title}</h2>
              <p className="text-xs text-white/70 mt-1 line-clamp-1">{featured.description}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                  <Play className="w-3 h-3" /> Watch Now
                </span>
                <span className="text-[10px] text-white/50 font-mono">{featured.duration}</span>
              </div>
            </div>
          </button>
        )}

        {/* Moderation note */}
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-border/50 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
          <span>Every upload is screened by Odeneho AI for topic relevance, then listed publicly. Off-topic submissions go to admin review.</span>
        </div>

        {/* Category tabs */}
        <div className="flex gap-1.5 px-4 py-3 overflow-x-auto scrollbar-hide">
          {CATEGORIES.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveCat(id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeCat === id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-foreground hover:bg-accent"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 px-4 pb-6">
          {filtered.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onClick={() => {
                if (video.isPremium) return;
                setSelectedVideo(video);
              }}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <Film className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No content in this category yet</p>
          </div>
        )}
      </div>

      <VideoUploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSubmitted={() => setRefresh((n) => n + 1)}
      />
    </div>
  );
}
