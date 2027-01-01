import { useEffect, useState } from "react";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DipaIcon } from "@/components/DipaIcon";

const THEME_KEY = "dipa_theme";

export default function LandingPage() {
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === "dark" : document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  return (
    <div className="flex min-h-[100svh] flex-col overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex h-[68px] w-full max-w-7xl shrink-0 items-center justify-between px-5 sm:px-8">
        <button type="button" onClick={() => navigate("/")} className="flex items-center gap-2.5" aria-label="Dipa home">
          <DipaIcon src="/dipa-icon.png" size="sm" />
          <span className="text-lg font-semibold tracking-tight">Dipa</span>
        </button>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={toggleTheme} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"} title={isDark ? "Light theme" : "Dark theme"}>
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>Sign in</Button>
          <Button size="sm" onClick={() => navigate("/auth?mode=signup")}>Get started <ArrowRight className="ml-1.5 h-4 w-4" /></Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-7 sm:px-8">
        <section className="relative flex w-full max-w-7xl items-center justify-center overflow-hidden rounded-[1.75rem] border border-border bg-card px-6 py-12 text-center sm:px-12 md:min-h-[min(680px,calc(100svh-142px))] md:py-16">
          <div className="pointer-events-none absolute -left-28 -top-32 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 -right-24 h-96 w-96 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="relative mx-auto max-w-4xl">
            <div className="mx-auto mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
              <DipaIcon src="/dipa-icon.png" size="md" />
            </div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-primary sm:text-sm">Think clearly. Move forward.</p>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-7xl">
              One conversation.<br className="hidden sm:block" /> <span className="text-primary">More possibilities.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Dipa helps you investigate questions, research information, analyse evidence, solve problems, develop professional documents and bring creative ideas to life — all through one intelligent chat.
            </p>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
              Start with a question, a challenge or a task. Explain what you need, and work through it with Dipa.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" onClick={() => navigate("/auth?mode=signup")}>Start with Dipa <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/auth")}>Sign in to your account</Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="flex h-[52px] shrink-0 items-center justify-center border-t border-border px-5 text-xs text-muted-foreground">
        Dipa <span className="mx-1.5 text-primary">·</span> By Amineva Global
      </footer>
    </div>
  );
}
