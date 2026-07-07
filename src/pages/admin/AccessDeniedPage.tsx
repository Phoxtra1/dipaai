import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";
import { grantAdminAccess } from "@/services/adminRoleService";

export default function AccessDeniedPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh flex items-center justify-center p-6 bg-background">
      <div className="max-w-md text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-semibold mb-2">Access Denied</h1>
        <p className="text-sm text-muted-foreground mb-6">
          The ODE AI Admin Console is restricted to authorized administrators.
          Ask a Super Admin to grant your account access.
        </p>
        <div className="flex gap-2 justify-center">
          <Button variant="outline" className="rounded-lg" onClick={() => navigate("/")}>Back to Odeneho</Button>
          <Button
            className="rounded-lg"
            onClick={() => { grantAdminAccess(); navigate("/admin"); }}
            title="Dev-only: grants Super Admin locally until real RBAC is wired"
          >
            Grant admin (dev)
          </Button>
        </div>
      </div>
    </div>
  );
}
