import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, History, LogOut, MessageSquarePlus, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DipaIcon } from "@/components/DipaIcon";
import { getCurrentUser, logout } from "@/services/authFrontendService";
import { ChatSession, createSession, loadSessions, setActiveSessionId } from "@/services/chatSessionService";

const THEME_KEY = "dipa_theme";

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [recent, setRecent] = useState<ChatSession[]>([]);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === "dark" : document.documentElement.classList.contains("dark");
  });

  useEffect(() => { setRecent(loadSessions().slice(0, 5)); }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", isDark); }, [isDark]);

  const start = () => {
    const session = createSession();
    setActiveSessionId(session.id);
    navigate("/chat");
  };
  const signOut = async () => {
    await logout();
    navigate("/auth", { replace: true });
  };
  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  };

  return (
    <div className="min-h-[100svh] bg-background text-foreground">
      <header className="flex h-[68px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div className="flex items-center gap-2.5"><DipaIcon src="/dipa-icon.png" size="sm" /><span className="text-lg font-semibold">Dipa</span></div>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">{user?.name || "Welcome"}</span>
          <Button size="icon" variant="ghost" onClick={toggleTheme} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>{isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          <Button size="icon" variant="ghost" aria-label="Sign out" onClick={signOut}><LogOut className="h-4 w-4" /></Button>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col px-5 py-10 sm:px-8 md:py-14">
        <section className="relative overflow-hidden rounded-[1.75rem] border border-border bg-card px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl" />
          <div className="relative mx-auto max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Your workspace</p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.</h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
              What would you like to work on? Ask Dipa to investigate, research, analyse information, solve a problem, prepare a document or develop a creative idea. You can do it all in one conversation.
            </p>
            <Button className="mt-7" size="lg" onClick={start}><MessageSquarePlus className="mr-2 h-5 w-5" />Start a conversation</Button>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><History className="h-5 w-5 text-primary" />Recent conversations</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/chat")}>Open chat <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </div>
          {recent.length ? (
            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {recent.map((session) => (
                <button key={session.id} onClick={() => { setActiveSessionId(session.id); navigate("/chat"); }} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-muted/50">
                  <span className="truncate text-sm font-medium">{session.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{new Date(session.createdAt).toLocaleDateString()}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">Your recent conversations will appear here.</div>
          )}
        </section>
      </main>
      <footer className="border-t border-border px-5 py-5 text-center text-xs text-muted-foreground">Dipa <span className="mx-1.5 text-primary">·</span> By Amineva Global</footer>
    </div>
  );
}
