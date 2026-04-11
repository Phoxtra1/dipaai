import { BookOpen, Headphones, FileText, Feather } from "lucide-react";
import { LIBRARY_CONTENT, type LibraryItem } from "@/data/libraryContent";

interface LibraryHomeProps {
  onSelectItem: (item: LibraryItem) => void;
}

const CATEGORIES = [
  { id: "books", label: "Books", icon: BookOpen },
  { id: "poetry", label: "Poetry", icon: Feather },
  { id: "essays", label: "Essays", icon: FileText },
  { id: "audio", label: "Audio", icon: Headphones },
];

function ContentCard({ item, onClick }: { item: LibraryItem; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col rounded-xl border border-border bg-card overflow-hidden transition-all duration-300 hover:shadow-lg hover:border-primary/30 hover:-translate-y-1 active:scale-[0.98] text-left"
    >
      {/* Cover */}
      <div className="relative aspect-[3/4] bg-muted overflow-hidden">
        {item.coverImage ? (
          <img
            src={item.coverImage}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent">
            <BookOpen className="w-10 h-10 text-primary/40" />
          </div>
        )}
        {item.isPremium && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white shadow-sm">
            PREMIUM
          </span>
        )}
      </div>
      {/* Info */}
      <div className="p-3 flex-1 flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-tight">
          {item.title}
        </h3>
        <p className="text-[11px] text-muted-foreground">{item.author}</p>
        <p className="text-[10px] text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
          {item.description}
        </p>
      </div>
    </button>
  );
}

export function LibraryHome({ onSelectItem }: LibraryHomeProps) {
  const byCategory = (cat: string) =>
    LIBRARY_CONTENT.filter((i) => i.category === cat);

  return (
    <div className="flex-1 overflow-y-auto chat-scroll">
      {/* Hero */}
      <div className="px-4 pt-6 pb-4 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
          <BookOpen className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Library</h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
          Explore books, poetry, and creative works. Read, listen, and interact with an AI narrator.
        </p>
      </div>

      {/* Category chips */}
      <div className="flex gap-2 px-4 pb-4 overflow-x-auto scrollbar-hide">
        {CATEGORIES.map(({ id, label, icon: Icon }) => {
          const count = byCategory(id).length;
          return (
            <a
              key={id}
              href={`#section-${id}`}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-foreground hover:bg-primary/5 hover:border-primary/30 transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-primary" />
              {label}
              {count > 0 && (
                <span className="text-[10px] text-muted-foreground">({count})</span>
              )}
            </a>
          );
        })}
      </div>

      {/* Content sections */}
      {CATEGORIES.map(({ id, label }) => {
        const items = byCategory(id);
        if (items.length === 0) return null;
        return (
          <section key={id} id={`section-${id}`} className="px-4 pb-6">
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-primary" />
              {label}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => (
                <ContentCard
                  key={item.id}
                  item={item}
                  onClick={() => onSelectItem(item)}
                />
              ))}
            </div>
          </section>
        );
      })}

      {/* Empty state for categories with no content */}
      {CATEGORIES.filter(({ id }) => byCategory(id).length === 0).length > 0 && (
        <div className="px-4 pb-6 text-center">
          <p className="text-xs text-muted-foreground">More content is being curated. Stay tuned.</p>
        </div>
      )}
    </div>
  );
}
