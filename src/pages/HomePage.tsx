import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquarePlus, History, Settings as SettingsIcon, Key, KeyRound, Columns3, BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DipaIcon } from "@/components/DipaIcon";
import { getCurrentUser, logout } from "@/services/authFrontendService";
import { loadSessions, createSession, setActiveSessionId, ChatSession } from "@/services/chatSessionService";

export default function HomePage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);

  useEffect(() => {
    const sessions = loadSessions();
    setRecentChats(sessions.slice(0, 4)); // Show only top 4 recent
  }, []);

  const handleStartChat = () => {
    const newSession = createSession();
    setActiveSessionId(newSession.id);
    navigate("/chat");
  };

  const handleResumeChat = (id: string) => {
    setActiveSessionId(id);
    navigate("/chat");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/50 backdrop-blur-xl sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <DipaIcon src="/dipa-icon.png" size="sm" />
          <h1 className="text-xl font-bold text-foreground tracking-tight">Dipa</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground hidden sm:inline-block">
            Welcome, {user?.name || "User"}
          </span>
          <Button variant="ghost" size="sm" onClick={() => navigate("/chat")} className="rounded-xl">
            <History className="w-4 h-4 mr-2" />
            Chat Interface
          </Button>
          <Button variant="outline" size="sm" onClick={handleLogout} className="rounded-xl">
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 flex flex-col gap-10 mt-8">
        
        {/* Hero Section */}
        <section className="flex flex-col items-center text-center space-y-6">
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-2">
            <DipaIcon src="/dipa-icon.png" size="lg" />
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
            How can I help you today?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Experience the next generation of SI. Generate text, images, and stories seamlessly.
          </p>
          <Button size="lg" className="rounded-xl h-14 px-8 text-lg shadow-xl shadow-primary/20 hover:scale-105 transition-transform" onClick={handleStartChat}>
            <MessageSquarePlus className="w-6 h-6 mr-3" />
            Start a New Chat
          </Button>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          {/* Recent History */}
          <section className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                Recent Conversations
              </h3>
              <Button variant="ghost" size="sm" onClick={() => navigate("/chat")} className="text-xs rounded-lg">
                View All
              </Button>
            </div>
            
            {recentChats.length === 0 ? (
              <div className="text-sm text-muted-foreground py-8 text-center bg-muted/30 rounded-xl">
                No recent chats found. Start a new one!
              </div>
            ) : (
              <ul className="space-y-2">
                {recentChats.map((chat) => (
                  <li key={chat.id}>
                    <button
                      onClick={() => handleResumeChat(chat.id)}
                      className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors text-left group"
                    >
                      <span className="text-sm font-medium truncate pr-4 text-foreground group-hover:text-primary transition-colors">
                        {chat.title}
                      </span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {new Date(chat.createdAt).toLocaleDateString()}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quick Access */}
          <section className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Key className="w-5 h-5 text-primary" />
              Quick Access
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => navigate("/developer")} className="h-auto py-4 flex flex-col items-center gap-2 rounded-xl border-border/50 hover:bg-muted/50 hover:border-border">
                <Key className="w-6 h-6 text-primary" />
                <span className="text-sm">Dipa SI API</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/api-keys")} className="h-auto py-4 flex flex-col items-center gap-2 rounded-xl border-border/50 hover:bg-muted/50 hover:border-border">
                <KeyRound className="w-6 h-6 text-primary" />
                <span className="text-sm">API Keys</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/compare")} className="h-auto py-4 flex flex-col items-center gap-2 rounded-xl border-border/50 hover:bg-muted/50 hover:border-border">
                <Columns3 className="w-6 h-6 text-primary" />
                <span className="text-sm">Compare Models</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/settings")} className="h-auto py-4 flex flex-col items-center gap-2 rounded-xl border-border/50 hover:bg-muted/50 hover:border-border">
                <SettingsIcon className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm">Settings</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/saved-runs")} className="h-auto py-4 flex flex-col items-center gap-2 rounded-xl border-border/50 hover:bg-muted/50 hover:border-border">
                <BookMarked className="w-6 h-6 text-primary" />
                <span className="text-sm">Saved Runs</span>
              </Button>
            </div>
          </section>

        </div>

      </main>
    </div>
  );
}
