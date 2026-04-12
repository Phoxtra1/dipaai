import { useState, useRef, useEffect } from "react";
import { Compass, BookOpen, Radio, Newspaper, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExploreDropdownProps {
  onNavigate: (destination: string) => void;
}

const EXPLORE_ITEMS = [
  { id: "library", label: "Library", icon: BookOpen, description: "Books, poetry & creative works", available: true },
  { id: "storytelling", label: "Storytelling", icon: Mic, description: "Curated video narratives", available: true },
  { id: "live", label: "Live", icon: Radio, description: "Live storytelling & discussions", available: true },
  { id: "news", label: "News", icon: Newspaper, description: "Latest reports & insights", available: true },
];

export function ExploreDropdown({ onNavigate }: ExploreDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <Button
        size="icon"
        variant="ghost"
        onClick={() => setOpen(!open)}
        title="Explore"
        className="rounded-xl"
      >
        <Compass className="w-4 h-4" />
      </Button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 w-56 rounded-xl border border-border bg-popover shadow-lg z-50 animate-fade-in overflow-hidden">
          <div className="px-3 py-2 border-b border-border">
            <p className="text-xs font-semibold text-foreground">Explore</p>
          </div>
          {EXPLORE_ITEMS.map(({ id, label, icon: Icon, description, available }) => (
            <button
              key={id}
              onClick={() => {
                if (available) {
                  onNavigate(id);
                  setOpen(false);
                }
              }}
              disabled={!available}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                available
                  ? "hover:bg-accent cursor-pointer"
                  : "opacity-40 cursor-not-allowed"
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                available ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{label}</p>
                <p className="text-[10px] text-muted-foreground">{description}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
