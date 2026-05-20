import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LibraryHome } from "@/components/library/LibraryHome";
import { BookDetail } from "@/components/library/BookDetail";
import type { LibraryItem } from "@/data/libraryContent";

import { useNavigate } from "react-router-dom";

interface LibraryPageProps {
  onBack?: () => void;
}

export default function LibraryPage({ onBack }: LibraryPageProps = {}) {
  const navigate = useNavigate();
  const [selectedItem, setSelectedItem] = useState<LibraryItem | null>(null);

  return (
    <div className="h-full flex flex-col bg-background">
      {!selectedItem ? (
        <>
          {/* Library header */}
          <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
            <Button size="icon" variant="ghost" onClick={() => onBack ? onBack() : navigate(-1)} className="rounded-xl h-8 w-8">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-base font-bold text-foreground">📚 Library</h1>
          </header>
          <LibraryHome onSelectItem={setSelectedItem} />
        </>
      ) : (
        <BookDetail item={selectedItem} onBack={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
