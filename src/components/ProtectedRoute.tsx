import { Outlet } from "react-router-dom";

/**
 * Temporary public-access mode.
 * Authentication remains available in the backend for a later rollout, but
 * the application does not require sign-in or account creation at present.
 */
export const AUTH_GATE_ENABLED = false;

export function ProtectedRoute() {
  return <Outlet />;
}
