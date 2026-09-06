import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { isAuthenticated, refreshSession } from "@/services/authFrontendService";

export function ProtectedRoute() {
  // Optimistic first paint from the cached user, then re-validate the session.
  const [allowed, setAllowed] = useState<boolean | null>(() => (isAuthenticated() ? true : null));

  useEffect(() => {
    let active = true;
    refreshSession().then((user) => {
      if (active) setAllowed(!!user);
    });
    return () => {
      active = false;
    };
  }, []);

  if (allowed === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!allowed) return <Navigate to="/auth" replace />;

  return <Outlet />;
}
