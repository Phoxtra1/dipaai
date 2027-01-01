import { useEffect, useState } from "react";
import { ArrowUpRight, Moon, Search, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DipaIcon } from "@/components/DipaIcon";

const THEME_KEY = "dipa_theme";
const INTRO_LINES = [
  "Talk to AI.",
  "Talk to Dipa.",
  "Hello, I'm Dipa. What can I help you with today?",
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === "dark" : true;
  });
  const [prompt, setPrompt] = useState("");
  const [lineIndex, setLineIndex] = useState(0);
  const [typedLine, setTypedLine] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  useEffect(() => {
    const line = INTRO_LINES[lineIndex];
    let delay = deleting ? 34 : 72;

    if (!deleting && typedLine === line) {
      delay = 1450;
    } else if (deleting && typedLine.length === 0) {
      delay = 260;
    }

    const timer = window.setTimeout(() => {
      if (!deleting && typedLine === line) {
        setDeleting(true);
      } else if (deleting && typedLine.length === 0) {
        setDeleting(false);
        setLineIndex((current) => (current + 1) % INTRO_LINES.length);
      } else {
        setTypedLine(deleting ? line.slice(0, typedLine.length - 1) : line.slice(0, typedLine.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [deleting, lineIndex, typedLine]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  const startWithPrompt = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const destination = prompt.trim()
      ? `/chat?prompt=${encodeURIComponent(prompt.trim())}`
      : "/chat";
    navigate(`/auth?mode=signup&next=${encodeURIComponent(destination)}`);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center justify-between px-5 sm:px-8">
        <button type="button" onClick={() => navigate("/")} className="flex items-center gap-2.5" aria-label="Dipa home">
          <DipaIcon src="/dipa-icon.png" size="sm" />
          <span className="text-lg font-semibold tracking-tight">Dipa</span>
        </button>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={toggleTheme} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"} title={isDark ? "Light theme" : "Dark theme"}>
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button size="sm" onClick={() => navigate("/auth")}>Get started</Button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 items-center justify-center px-5 py-3 sm:px-8">
        <section className="relative flex h-full w-full max-w-7xl items-center justify-center overflow-hidden rounded-[1.75rem] border border-border bg-card px-5 py-7 text-center sm:px-10 md:px-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-24 top-1/4 h-64 w-64 rounded-full bg-foreground/[0.025] blur-3xl" />
            <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-foreground/[0.035] blur-3xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
          </div>

          <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background shadow-sm sm:mb-6 sm:h-14 sm:w-14">
              <DipaIcon src="/dipa-icon.png" size="md" />
            </div>

            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground sm:text-xs">
              Amineva intelligence
            </p>

            <h1 className="min-h-[2.4em] text-3xl font-bold leading-[1.12] tracking-tight sm:min-h-[1.25em] sm:text-5xl md:text-6xl lg:text-7xl" aria-live="polite">
              {typedLine}
              <span className="ml-1 inline-block h-[0.82em] w-[2px] translate-y-[0.06em] animate-pulse bg-foreground" aria-hidden="true" />
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:mt-5 sm:text-base sm:leading-7 md:text-lg">
              A general-purpose intelligence foundation built to understand, reason, create and help solve problems across domains — with a future that can extend beyond screens into connected systems and machines.
            </p>

            <form onSubmit={startWithPrompt} className="mt-7 w-full max-w-2xl sm:mt-9">
              <label htmlFor="dipa-home-prompt" className="sr-only">What would you like Dipa to help with?</label>
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-background p-2 pl-4 shadow-lg shadow-black/[0.06] transition-colors focus-within:border-accent">
                <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                <input
                  id="dipa-home-prompt"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Ask Dipa anything or describe a task…"
                  className="h-11 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground sm:text-base"
                />
                <Button type="submit" className="h-11 shrink-0 rounded-xl px-4 sm:px-5">
                  Talk to Dipa <ArrowUpRight className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground sm:text-xs">
                Start with an idea, a question, a challenge or something you want to build.
              </p>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-muted-foreground sm:mt-8 sm:text-xs">
              <span>Reasoning</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>Creation</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>Problem solving</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>Connected intelligence</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="flex h-10 shrink-0 items-center justify-center border-t border-border px-5 text-[11px] text-muted-foreground">
        © {new Date().getFullYear()} Amineva Global. All rights reserved.
      </footer>
    </div>
  );
}