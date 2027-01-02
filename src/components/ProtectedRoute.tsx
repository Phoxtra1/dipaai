import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { refreshSession } from "@/services/authFrontendService";

/** Customer workspaces require a validated Supabase session. */
export function ProtectedRoute() {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;
    refreshSession().then((user) => {
      if (active) {
        setAuthenticated(Boolean(user));
        setChecking(false);
      }
    });
    return () => { active = false; };
  }, []);

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">Checking your Dipa session…</div>;
  }
  if (!authenticated) {
    return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace state={{ from: location }} />;
  }
  return <Outlet />;
}
