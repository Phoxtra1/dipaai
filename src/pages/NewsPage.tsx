import { useState, useEffect } from "react";
import { ArrowLeft, Lock, Volume2, Film, Clock, Radio, ExternalLink, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface NewsPageProps {
  onBack?: () => void;
}

interface RSSArticle {
  id: string;
  headline: string;
  summary: string;
  content: string;
  link: string;
  imageUrl?: string;
  timePosted: string;
  category: string;
}

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "breaking", label: "Breaking" },
  { id: "world", label: "World" },
  { id: "africa", label: "Africa" },
  { id: "technology", label: "Technology" },
];

function timeAgo(isoStr: string) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function categorizeArticle(title: string, content: string): string {
  const text = (title + " " + content).toLowerCase();
  if (text.includes("tech") || text.includes("ai ") || text.includes("digital") || text.includes("cyber") || text.includes("software")) return "technology";
  if (text.includes("africa") || text.includes("ghana") || text.includes("nigeria") || text.includes("kenya") || text.includes("zambia") || text.includes("sierra leone") || text.includes("rwanda")) return "africa";
  if (text.includes("breaking") || text.includes("urgent") || text.includes("just in")) return "breaking";
  return "world";
}

function parseRSSFromHTML(html: string): RSSArticle[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/xml");
  const items = doc.querySelectorAll("item");
  const articles: RSSArticle[] = [];

  items.forEach((item, i) => {
    const title = item.querySelector("title")?.textContent ?? "Untitled";
    const link = item.querySelector("link")?.textContent ?? "";
    const pubDate = item.querySelector("pubDate")?.textContent ?? new Date().toISOString();
    const descriptionRaw = item.querySelector("description")?.textContent ?? "";
    
    // Extract content from content:encoded or description
    const contentEncoded = item.getElementsByTagNameNS("*", "encoded")?.[0]?.textContent ?? descriptionRaw;
    
    // Strip HTML tags for summary
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = contentEncoded;
    const textContent = tempDiv.textContent ?? "";
    const summary = textContent.slice(0, 200).trim() + (textContent.length > 200 ? "..." : "");
    
    // Try to find image
    const imgMatch = contentEncoded.match(/<img[^>]+src=["']([^"']+)["']/);
    const imageUrl = imgMatch?.[1] ?? undefined;

    const category = categorizeArticle(title, textContent);

    articles.push({
      id: `rss-${i}`,
      headline: title,
      summary,
      content: textContent.slice(0, 2000),
      link,
      imageUrl,
      timePosted: new Date(pubDate).toISOString(),
      category,
    });
  });

  return articles;
}

function ArticleCard({ article, onClick }: { article: RSSArticle; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left p-4 border-b border-border hover:bg-accent/30 transition-colors">
      <div className="flex items-start gap-3">
        {article.imageUrl && (
          <img src={article.imageUrl} alt="" className="w-20 h-14 rounded-lg object-cover shrink-0" loading="lazy" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{article.category}</span>
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" /> {timeAgo(article.timePosted)}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">{article.headline}</h3>
          <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">{article.summary}</p>
        </div>
      </div>
    </button>
  );
}

function ArticleView({ article, onBack }: { article: RSSArticle; onBack: () => void }) {
  return (
    <div className="flex-1 overflow-y-auto chat-scroll">
      <div className="px-4 py-3">
        <button onClick={onBack} className="flex items-center gap-1 text-xs text-primary hover:underline mb-3">
          <ArrowLeft className="w-3 h-3" /> Back to news
        </button>
      </div>
      {article.imageUrl && (
        <div className="px-4 mb-4">
          <img src={article.imageUrl} alt="" className="w-full rounded-xl object-cover max-h-48" loading="lazy" />
        </div>
      )}
      <div className="px-4 pb-8">
        <span className="text-[10px] font-medium text-primary uppercase tracking-wider">{article.category}</span>
        <h1 className="text-xl font-bold text-foreground mt-1 leading-tight">{article.headline}</h1>
        <p className="text-xs text-muted-foreground mt-2">{timeAgo(article.timePosted)}</p>

        <div className="flex gap-2 mt-4">
          <Button size="sm" variant="outline" className="rounded-lg text-xs gap-1" disabled>
            <Volume2 className="w-3 h-3" /> Listen
          </Button>
          <a href={article.link} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="rounded-lg text-xs gap-1">
              <ExternalLink className="w-3 h-3" /> Read on Amnewsworld
            </Button>
          </a>
        </div>

        <div className="mt-6 text-sm text-foreground leading-relaxed whitespace-pre-line">
          {article.content}
        </div>
      </div>
    </div>
  );
}

function WebRadio() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mx-4 mb-4 rounded-xl border border-border bg-card overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-accent/30 transition-colors"
      >
        <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center">
          <Radio className="w-4 h-4 text-destructive" />
        </div>
        <div className="flex-1 text-left">
          <p className="text-sm font-semibold text-foreground">AM News Radio</p>
          <p className="text-[10px] text-muted-foreground">Live web radio — radio.amnewsworld.com</p>
        </div>
        <span className="text-[10px] text-destructive font-bold animate-pulse">● LIVE</span>
      </button>
      {expanded && (
        <div className="border-t border-border">
          <iframe
            src="https://radio.amnewsworld.com"
            className="w-full h-48 border-0"
            title="AM News Radio"
            allow="autoplay"
          />
        </div>
      )}
    </div>
  );
}

export default function NewsPage({ onBack }: NewsPageProps = {}) {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState("all");
  const [selectedArticle, setSelectedArticle] = useState<RSSArticle | null>(null);
  const [articles, setArticles] = useState<RSSArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRSS = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch via a CORS proxy or directly if allowed
      const proxyUrl = "https://api.allorigins.win/raw?url=" + encodeURIComponent("https://www.amnewsworld.com/feed/");
      const resp = await fetch(proxyUrl);
      if (!resp.ok) throw new Error("Failed to fetch news feed");
      const xml = await resp.text();
      const parsed = parseRSSFromHTML(xml);
      setArticles(parsed);
    } catch (err: any) {
      console.error("RSS fetch error:", err);
      setError("Unable to load live news feed. Showing cached content.");
      // Fallback to static content
      setArticles([
        {
          id: "static-1",
          headline: "Zambia Declares Fuel Supply Emergency as Middle East War Disrupts Global Oil Routes",
          summary: "The Zambian government has declared the country's fuel supply situation an emergency as the ongoing war in the Middle East continues to disrupt global oil shipments.",
          content: "The Zambian government has declared the country's fuel supply situation an emergency as the ongoing war in the Middle East continues to disrupt global oil shipments and drive up fuel prices. Although the conflict is taking place thousands of kilometers away, residents say its effects are being felt across Zambia due to supply disruptions linked to Iran's blockade of the Strait of Hormuz, one of the world's most critical oil shipping routes.\n\nMotorists and business owners report long delays and reduced access to fuel as supplies tighten. Some residents say they now spend significant time searching for petrol and diesel amid growing shortages.\n\nEnergy analysts warn that Zambia's situation reflects a broader challenge facing the continent. Authorities say the crisis could lead to further price increases if supply disruptions continue.",
          link: "https://www.amnewsworld.com/zambia-declares-fuel-supply-emergency-as-middle-east-war-disrupts-global-oil-routes/",
          timePosted: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          category: "africa",
        },
        {
          id: "static-2",
          headline: "Boat Race Unites Sierra Leone's Coastal Communities Amid Climate Pressures",
          summary: "A vibrant boat race held along Sierra Leone's coastline has brought together coastal communities highlighting environmental challenges and cultural heritage.",
          content: "A vibrant boat race held along Sierra Leone's coastline has brought together coastal communities highlighting how residents are balancing environmental challenges, cultural heritage, and new economic opportunities through tourism.\n\nThe Coastal Unity Boat Race, staged over the weekend in Freetown, featured 16 competing communities in a lively contest that blended tradition, competition, and celebration.",
          link: "https://www.amnewsworld.com/boat-race-unites-sierra-leones-coastal-communities-amid-climate-pressures/",
          timePosted: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          category: "africa",
        },
        {
          id: "static-3",
          headline: "Israel and US Launch Deadly Strikes on Iran, Iran Retaliates with Missile Attacks",
          summary: "A wave of attacks by Israel and the United States on Iran killed more than 25 people, targeting military sites.",
          content: "A wave of attacks by Israel and the United States on Iran on Monday killed more than 25 people, targeting military sites including installations of the Islamic Revolutionary Guard Corps.\n\nIn retaliation, Iran fired missiles toward Israel and neighboring Gulf Arab states. This marks one of the deadliest days in the ongoing Middle East tensions.",
          link: "https://www.amnewsworld.com/israel-and-us-launch-deadly-strikes-on-iran-iran-retaliates-with-missile-attacks/",
          timePosted: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
          category: "breaking",
        },
        {
          id: "static-4",
          headline: "Top Iranian Revolutionary Guard Intelligence Chief Killed in US-Israeli Strike",
          summary: "Major General Majid Khademi, head of intelligence for Iran's IRGC, has been reported killed in a targeted airstrike.",
          content: "Major General Majid Khademi, head of intelligence for Iran's elite Islamic Revolutionary Guard Corps (IRGC), has been reported killed in a targeted US-Israeli airstrike.\n\nIsrael's Defence Minister took responsibility for the operation, saying that Iran's leaders \"live with a sense of being targeted\" and that Israel will \"continue to hunt them down one by one.\"",
          link: "https://www.amnewsworld.com/top-iranian-revolutionary-guard-intelligence-chief-killed-in-us-israeli-strike-israel-says-hunting-leaders-one-by-one/",
          timePosted: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
          category: "breaking",
        },
        {
          id: "static-5",
          headline: "Singapore Expands Support for Vulnerable Families Through ComLink+ Programme",
          summary: "Singapore's efforts to support its most vulnerable families have taken a new direction through the ComLink+ initiative.",
          content: "Singapore's efforts to support its most vulnerable families have taken a new direction as authorities expand assistance through the ComLink+ initiative, aimed at helping low-income households overcome persistent poverty.\n\nThe programme is designed to make it easier for struggling families to access coordinated support services, including financial aid, employment guidance, and education assistance for children.",
          link: "https://www.amnewsworld.com/singapore-expands-support-for-vulnerable-families-through-comlink-programme/",
          timePosted: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          category: "world",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRSS();
  }, []);

  const filtered = activeCat === "all"
    ? articles
    : articles.filter((a) => a.category === activeCat);

  if (selectedArticle) {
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
        <Button size="icon" variant="ghost" onClick={() => onBack ? onBack() : navigate(-1)} className="rounded-xl h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-base font-bold text-foreground">📰 News</h1>
          <p className="text-[10px] text-muted-foreground">Amnewsworld — Latest reports and insights</p>
        </div>
        <Button size="icon" variant="ghost" onClick={fetchRSS} className="rounded-xl h-8 w-8" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto chat-scroll">
        {/* Web Radio */}
        <div className="pt-3">
          <WebRadio />
        </div>

        {error && (
          <div className="mx-4 mb-3 px-3 py-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs">
            {error}
          </div>
        )}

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

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onClick={() => setSelectedArticle(article)}
              />
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">No articles in this category yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
