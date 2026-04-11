import { useState } from "react";
import { ArrowLeft, Lock, BookOpen, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LibraryItem, BookChapter } from "@/data/libraryContent";
import { AvatarNarrator } from "./AvatarNarrator";
import ReactMarkdown from "react-markdown";

interface BookDetailProps {
  item: LibraryItem;
  onBack: () => void;
}

export function BookDetail({ item, onBack }: BookDetailProps) {
  const [activeChapter, setActiveChapter] = useState<BookChapter | null>(null);
  const [showNarrator, setShowNarrator] = useState(false);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-card">
        <Button size="icon" variant="ghost" onClick={onBack} className="rounded-xl h-8 w-8">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-foreground truncate">{item.title}</h2>
          <p className="text-[10px] text-muted-foreground">{item.author}</p>
        </div>
        <Button
          size="sm"
          variant={showNarrator ? "default" : "outline"}
          onClick={() => setShowNarrator(!showNarrator)}
          className="rounded-lg text-xs h-7 gap-1"
        >
          <BookOpen className="w-3 h-3" />
          {showNarrator ? "Hide Narrator" : "AI Narrator"}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto chat-scroll">
        {!activeChapter ? (
          /* Book overview */
          <div className="px-4 py-4">
            {/* Cover + info */}
            <div className="flex gap-4 mb-4">
              <div className="w-28 shrink-0 rounded-lg overflow-hidden shadow-md">
                {item.coverImage ? (
                  <img src={item.coverImage} alt={item.title} className="w-full aspect-[3/4] object-cover" />
                ) : (
                  <div className="w-full aspect-[3/4] bg-gradient-to-br from-primary/20 to-accent flex items-center justify-center">
                    <BookOpen className="w-8 h-8 text-primary/40" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-lg font-bold text-foreground">{item.title}</h1>
                <p className="text-xs text-muted-foreground mt-0.5">by {item.author}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {item.tags.map((tag) => (
                    <span key={tag} className="px-2 py-0.5 text-[10px] rounded-full bg-primary/10 text-primary font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3 leading-relaxed">{item.description}</p>
                <div className="flex items-center gap-2 mt-3">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{item.chapters.length} chapters</span>
                  {item.isPremium && (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      Premium Content
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Chapters */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-foreground flex items-center gap-2 mb-2">
                <span className="w-1 h-3 rounded-full bg-primary" />
                Chapters
              </h3>
              {item.chapters.map((chapter) => (
                <button
                  key={chapter.id}
                  onClick={() => {
                    if (chapter.isFree) {
                      setActiveChapter(chapter);
                    } else {
                      // Show unlock prompt
                      setActiveChapter(chapter);
                    }
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-accent/50 hover:border-primary/20 transition-all text-left group"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    chapter.isFree ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {chapter.isFree ? (
                      <BookOpen className="w-3.5 h-3.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{chapter.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {chapter.isFree ? "Free preview" : "Premium · Unlock to read"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Reading view */
          <div className="px-4 py-4">
            <button
              onClick={() => setActiveChapter(null)}
              className="flex items-center gap-1 text-xs text-primary hover:underline mb-3"
            >
              <ArrowLeft className="w-3 h-3" />
              Back to chapters
            </button>

            <h2 className="text-base font-bold text-foreground mb-1">{activeChapter.title}</h2>

            {activeChapter.isFree ? (
              <div className="prose-chat text-sm text-foreground leading-relaxed">
                <ReactMarkdown>{activeChapter.content}</ReactMarkdown>
              </div>
            ) : (
              <div className="mt-4 text-center py-8">
                <Lock className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-foreground mb-1">Premium Content</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
                  This chapter is available to premium subscribers. Upgrade to unlock the full reading experience with narration and deep explanations.
                </p>
                <Button size="sm" className="rounded-xl text-xs gap-1" disabled>
                  <Lock className="w-3 h-3" />
                  Unlock Coming Soon
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Narrator Panel */}
      {showNarrator && activeChapter && activeChapter.isFree && (
        <AvatarNarrator
          contentTitle={activeChapter.title}
          contentText={activeChapter.content}
          bookTitle={item.title}
        />
      )}
    </div>
  );
}
