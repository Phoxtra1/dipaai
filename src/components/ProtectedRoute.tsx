import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { isAuthenticated, refreshSession } from "@/services/authFrontendService";

/**
 * TEMPORARY: sign-in gate deactivated for testing while backend auth is fixed.
 * Set to `true` to re-activate the requirement to sign in.
 */
export const AUTH_GATE_ENABLED = false;

export function ProtectedRoute() {
  if (!AUTH_GATE_ENABLED) return <Outlet />;
  return <GatedRoute />;
}

function GatedRoute() {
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
