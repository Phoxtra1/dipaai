import { useState } from "react";
import { ArrowLeft, Lock, BookOpen, Clock, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LibraryItem, BookChapter } from "@/data/libraryContent";
import { AvatarNarrator } from "./AvatarNarrator";
import ReactMarkdown from "react-markdown";
import { exportBookToPdf, exportChapterToPdf } from "@/services/pdfExport";
import { toast } from "sonner";

interface BookDetailProps {
  item: LibraryItem;
  onBack: () => void;
}

export function BookDetail({ item, onBack }: BookDetailProps) {
  const [activeChapter, setActiveChapter] = useState<BookChapter | null>(null);
  const [showNarrator, setShowNarrator] = useState(false);

  const handleDownloadFull = () => {
    try {
      exportBookToPdf(
        { title: item.title, author: item.author, description: item.description },
        item.chapters.map((c) => ({ title: c.title, content: c.content })),
      );
      toast.success("PDF download started");
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate PDF");
    }
  };

  const handleDownloadChapter = (chapter: BookChapter) => {
    try {
      exportChapterToPdf(
        { title: item.title, author: item.author },
        { title: chapter.title, content: chapter.content },
      );
      toast.success("Chapter PDF download started");
    } catch (e: any) {
      toast.error(e?.message || "Failed to generate PDF");
    }
  };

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
          variant="outline"
          onClick={handleDownloadFull}
          title="Download full book as PDF"
          className="rounded-lg text-xs h-7 gap-1"
        >
          <Download className="w-3 h-3" />
          PDF
        </Button>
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

            {/* Chapters Full Content */}
            <div className="space-y-8 mt-6">
              {item.chapters.map((chapter) => (
                <div key={chapter.id}>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <span className="w-1 h-3 rounded-full bg-primary" />
                      {chapter.title}
                    </h3>
                    <button
                      onClick={() => handleDownloadChapter(chapter)}
                      className="flex items-center gap-1 text-[11px] text-primary hover:underline"
                      title="Download this chapter as PDF"
                    >
                      <Download className="w-3 h-3" /> Chapter PDF
                    </button>
                  </div>
                  <div className="prose-chat text-sm text-foreground leading-relaxed">
                    <ReactMarkdown>{chapter.content}</ReactMarkdown>
                  </div>
                </div>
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

            <div className="prose-chat text-sm text-foreground leading-relaxed">
              <ReactMarkdown>{activeChapter.content}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>

      {/* AI Narrator Panel */}
      {showNarrator && activeChapter && (
        <AvatarNarrator
          contentTitle={activeChapter.title}
          contentText={activeChapter.content}
          bookTitle={item.title}
        />
      )}
    </div>
  );
}
