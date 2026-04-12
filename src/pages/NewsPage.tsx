import { useState } from "react";
import { ArrowLeft, Lock, Volume2, Film, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NEWS_CONTENT, type NewsArticle } from "@/data/newsContent";

interface NewsPageProps {
  onBack: () => void;
}

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "breaking", label: "Breaking" },
  { id: "technology", label: "Technology" },
  { id: "business", label: "Business" },
  { id: "world", label: "World" },
];

function timeAgo(isoStr: string) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function ArticleCard({ article, onClick }: { article: NewsArticle; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left p-4 border-b border-border hover:bg-accent/30 transition-colors relative">
      {article.isPremium && (
        <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-lg">
          <div className="text-center">
            <Lock className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground font-medium">Unlock to read</p>
          </div>
        </div>
      )}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{article.category}</span>
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" /> {timeAgo(article.timePosted)}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-foreground leading-tight">{article.headline}</h3>
          <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{article.summary}</p>
        </div>
      </div>
    </button>
  );
}

function ArticleView({ article, onBack }: { article: NewsArticle; onBack: () => void }) {
  return (
    <div className="flex-1 overflow-y-auto chat-scroll">
      <div className="px-4 py-3">
        <button onClick={onBack} className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
          <ArrowLeft className="w-3 h-3" /> Back to news
        </button>
      </div>
      <div className="px-4 pb-8">
        <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{article.category}</span>
        <h1 className="text-xl font-bold text-foreground mt-1 leading-tight">{article.headline}</h1>
        <p className="text-xs text-muted-foreground mt-2">{timeAgo(article.timePosted)}</p>

        <div className="flex gap-2 mt-4">
          <Button size="sm" variant="outline" className="rounded-lg text-xs gap-1" disabled>
            <Volume2 className="w-3 h-3" /> Listen
          </Button>
          {article.linkedVideoId && (
            <Button size="sm" variant="outline" className="rounded-lg text-xs gap-1" disabled>
              <Film className="w-3 h-3" /> Watch
            </Button>
          )}
        </div>

        <div className="mt-6 text-sm text-foreground leading-relaxed whitespace-pre-line">
          {article.content}
        </div>
      </div>
    </div>
  );
}

export default function NewsPage({ onBack }: NewsPageProps) {
  const [activeCat, setActiveCat] = useState("all");
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  const filtered = activeCat === "all"
    ? NEWS_CONTENT
    : NEWS_CONTENT.filter((a) => a.category === activeCat);

  if (selectedArticle && !selectedArticle.isPremium) {
    return (
      <div className="h-full flex flex-col bg-background">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <Button size="icon" variant="ghost" onClick={() => setSelectedArticle(null)} className="rounded-xl h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-base font-bold text-foreground">📰 Article</h1>
        </header>
        <ArticleView article={selectedArticle} onBack={() => setSelectedArticle(null)} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
        <Button size="icon" variant="ghost" onClick={onBack} className="rounded-xl h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-base font-bold text-foreground">📰 News</h1>
          <p className="text-[10px] text-muted-foreground">Latest reports and insights</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto chat-scroll">
        {/* Category tabs */}
        <div className="flex gap-1.5 px-4 py-3 overflow-x-auto scrollbar-hide border-b border-border">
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

        {/* Articles */}
        <div className="divide-y divide-border">
          {filtered.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onClick={() => {
                if (!article.isPremium) setSelectedArticle(article);
              }}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">No articles in this category yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
