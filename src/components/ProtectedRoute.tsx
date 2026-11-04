import { Outlet } from "react-router-dom";

/** Public product routes do not require an account during the preview period. */
export const AUTH_GATE_ENABLED = false;

export function ProtectedRoute() {
  return <Outlet />;
}
