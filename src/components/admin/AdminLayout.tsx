import { Outlet, useNavigate, Navigate } from "react-router-dom";
import { AdminSidebar } from "./AdminSidebar";
import { Button } from "@/components/ui/button";
import { Home, LogOut } from "lucide-react";
import {
  ADMIN_ROLES, getCurrentAdminRole, hasAdminAccess, revokeAdminAccess,
  setCurrentAdminRole, type AdminRole,
} from "@/services/adminRoleService";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export function AdminLayout() {
  const navigate = useNavigate();
  // TEMP
// if (!hasAdminAccess()) ...

return (
    <div>
        ADMIN LAYOUT LOADED
        <Outlet />
    </div>
);
  const role = getCurrentAdminRole() as AdminRole;

  return (
    <div className="min-h-dvh flex bg-background">
      <AdminSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-border bg-card/60 backdrop-blur flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="text-sm text-muted-foreground">Admin Console</div>
          <div className="flex items-center gap-2">
            <div className="text-xs text-muted-foreground hidden md:inline">Viewing as</div>
            <Select
              value={role}
              onValueChange={(v) => { setCurrentAdminRole(v as AdminRole); window.location.reload(); }}
            >
              <SelectTrigger className="h-8 w-[180px] text-xs rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ADMIN_ROLES.map((r) => (
                  <SelectItem key={r.id} value={r.id} className="text-xs">{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => navigate("/")}>
              <Home className="w-4 h-4 mr-1" /> Odeneho
            </Button>
            <Button size="sm" variant="ghost" className="rounded-lg" onClick={() => { revokeAdminAccess(); navigate("/"); }}>
              <LogOut className="w-4 h-4 mr-1" /> Exit
            </Button>
          </div>
        </header>
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="p-6 max-w-[1400px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
