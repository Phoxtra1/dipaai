import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { login, register } from "@/services/authFrontendService";
import { DipaIcon } from "@/components/DipaIcon";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(() => window.location.pathname.startsWith("/admin/login") || new URLSearchParams(window.location.search).get("mode") !== "signup");
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminLogin = location.pathname.startsWith("/admin/login");
  const [searchParams] = useSearchParams();
  const requestedNext = searchParams.get("next") || "/home";
  const nextPath = isAdminLogin ? "/admin" : requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.startsWith("/admin") ? requestedNext : "/home";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const res = await login(email, password);
        if (res.error) throw new Error(res.error);
        toast.success("Welcome back to Dipa!");
      } else {
        const res = await register(name, email, password);
        if (res.error) throw new Error(res.error);
        if (!res.token) { toast.success("Account created. Check your email to confirm it, then sign in."); setIsLogin(true); navigate("/auth", { replace: true }); return; }
        toast.success("Account created successfully!");
      }
      navigate(nextPath, { replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md z-10">
        <div className="flex flex-col items-center mb-8">
          {isAdminLogin ? (
            <DipaIcon src="/dipa-icon.png" size="lg" className="mb-4" />
          ) : (
            <button type="button" onClick={() => navigate("/")} aria-label="Return to Dipa homepage" className="mb-4 rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4">
              <DipaIcon src="/dipa-icon.png" size="lg" />
            </button>
          )}
          <h1 className="text-3xl font-bold tracking-tight text-foreground text-center">
            {isAdminLogin ? "Administrator sign in" : isLogin ? "Welcome back" : "Create an account"}
          </h1>
          <p className="text-muted-foreground mt-2 text-center">
            {isAdminLogin ? "Sign in with an authorised administrator account." : isLogin ? "Enter your credentials to access Dipa." : "Create your Dipa account."}
          </p>
        </div>

        <div className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="bg-background/50 border-border/50 focus:border-primary"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-background/50 border-border/50 focus:border-primary"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isLogin ? undefined : 8}
                autoComplete={isLogin ? "current-password" : "new-password"}
                className="bg-background/50 border-border/50 focus:border-primary"
              />
              {!isLogin && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
            </div>

            <Button type="submit" className="w-full mt-6 rounded-xl h-11 text-base group" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isAdminLogin ? "Sign in to administration" : isLogin ? "Sign In" : "Sign Up"}
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </form>

          {!isAdminLogin && (
            <div className="mt-6 text-center text-sm text-muted-foreground">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-primary font-medium hover:underline focus:outline-none">
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
