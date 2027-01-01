import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { AdminSidebar } from "./AdminSidebar";
import { Button } from "@/components/ui/button";
import { Home, MessageSquare, ShieldAlert } from "lucide-react";
import { fetchRoles, logout, refreshSession, type User } from "@/services/authFrontendService";
import { resolveAdminRole, type AdminRole } from "@/services/adminRoleService";

export function AdminLayout() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<AdminRole | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const signedInUser = await refreshSession();
        if (!signedInUser) {
          if (!cancelled) { setUser(null); setRole(null); setChecking(false); }
          return;
        }
        const roles = await fetchRoles(signedInUser.id);
        const resolved = resolveAdminRole(roles);
        if (!cancelled) {
          setUser(signedInUser);
          setRole(resolved);
          setChecking(false);
        }
      } catch {
        if (!cancelled) { setUser(null); setRole(null); setChecking(false); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (checking) {
    return <div className="min-h-dvh flex items-center justify-center bg-background text-sm text-muted-foreground">Verifying administrator access…</div>;
  }

  if (!user || !role) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="max-w-md text-center">
          <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-destructive" />
          <h1 className="text-xl font-semibold">Administrator access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">This area is restricted to authorised Dipa administrators. Public users cannot access administration tools.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => navigate("/")}>Return to Dipa</Button>
            {user ? (
              <Button onClick={async () => { await logout(); navigate("/admin/login?next=/admin"); }}>Sign out and switch account</Button>
            ) : (
              <Button onClick={() => navigate("/admin/login?next=/admin")}>Administrator sign in</Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex bg-background">
      <AdminSidebar role={role} />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="text-sm text-muted-foreground">Dipa Administration · {user.name}</div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => navigate("/chat")}><MessageSquare className="mr-1 h-4 w-4" /> Chat</Button>
            <Button size="sm" variant="ghost" onClick={() => navigate("/admin/developer")}>Developer Console</Button>
            <Button size="sm" variant="ghost" onClick={() => navigate("/")}><Home className="mr-1 h-4 w-4" /> Public Site</Button>
          </div>
        </header>
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="p-6 max-w-[1400px] mx-auto w-full"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
