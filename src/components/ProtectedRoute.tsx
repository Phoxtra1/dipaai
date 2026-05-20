import { Navigate, Outlet } from "react-router-dom";
import { isAuthenticated } from "@/services/authFrontendService";

export function ProtectedRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/auth" replace />;
  }

  return <Outlet />;
}
