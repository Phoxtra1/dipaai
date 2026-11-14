import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { WelcomeCover } from "@/components/WelcomeCover";
import { isAuthenticated } from "@/services/authFrontendService";

/** Public product routes do not require an account during the preview period. */
export const AUTH_GATE_ENABLED = false;

export function ProtectedRoute() {
  const location = useLocation();
  const [entered, setEntered] = useState(() => sessionStorage.getItem("dipa_inspection_entered") === "true");
  if (AUTH_GATE_ENABLED && !isAuthenticated()) return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!AUTH_GATE_ENABLED && !entered) return <WelcomeCover onEnter={() => { sessionStorage.setItem("dipa_inspection_entered", "true"); setEntered(true); }} />;
  return <Outlet />;
}
