import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Brain, Server, Plug, Cpu, Network, FileText, Wrench,
  Route, Boxes, MessageSquare, Database, BarChart3, Activity, ShieldCheck,
  ToggleLeft, ClipboardList, Settings, Bot,
} from "lucide-react";
import { canAccess, type AdminSection } from "@/services/adminRoleService";

const NAV: { to: string; label: string; icon: any; section: AdminSection; group: string }[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, section: "dashboard", group: "Overview" },
  { to: "/admin/di-ai", label: "DI AI", icon: Brain, section: "di_ai", group: "Overview" },

  { to: "/admin/gateway", label: "DI AI Gateway", icon: Server, section: "gateway", group: "Gateway" },
  { to: "/admin/providers", label: "AI Providers", icon: Plug, section: "providers", group: "Gateway" },
  { to: "/admin/models", label: "AI Models", icon: Cpu, section: "models", group: "Gateway" },
  { to: "/admin/orchestration", label: "Model Orchestration", icon: Network, section: "orchestration", group: "Gateway" },

  { to: "/admin/prompts", label: "Prompt Library", icon: FileText, section: "prompts", group: "Intelligence" },
  { to: "/admin/tools", label: "Tool Registry", icon: Wrench, section: "tools", group: "Intelligence" },
  { to: "/admin/api", label: "API Management", icon: Route, section: "api", group: "Intelligence" },

  { to: "/admin/components", label: "Platform Components", icon: Boxes, section: "components", group: "Applications" },
  { to: "/admin/dipa-chat", label: "Dipa Chat", icon: MessageSquare, section: "dipa_chat", group: "Applications" },
  { to: "/admin/dipa", label: "Dipa Agent", icon: Bot, section: "dipa", group: "Applications" },
  { to: "/admin/memory", label: "Memory", icon: Database, section: "memory", group: "Applications" },

  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, section: "analytics", group: "Observability" },
  { to: "/admin/monitoring", label: "Monitoring", icon: Activity, section: "monitoring", group: "Observability" },

  { to: "/admin/security", label: "Security Center", icon: ShieldCheck, section: "security", group: "Governance" },
  { to: "/admin/flags", label: "Feature Flags", icon: ToggleLeft, section: "flags", group: "Governance" },
  { to: "/admin/audit", label: "Audit Logs", icon: ClipboardList, section: "audit", group: "Governance" },
  { to: "/admin/settings", label: "System Settings", icon: Settings, section: "settings", group: "Governance" },
];

export function AdminSidebar() {
  const { pathname } = useLocation();
  const items = NAV.filter((n) => canAccess(n.section));
  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <aside className="w-64 shrink-0 h-dvh sticky top-0 border-r border-border bg-card/40 backdrop-blur flex flex-col">
      <div className="px-5 py-4 border-b border-border">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Amineva</div>
        <div className="text-sm font-semibold text-foreground">DI AI Admin</div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {groups.map((g) => (
          <div key={g}>
            <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{g}</div>
            <ul className="space-y-0.5">
              {items.filter((i) => i.group === g).map((item) => {
                const active = pathname === item.to || (item.to !== "/admin" && pathname.startsWith(item.to));
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === "/admin"}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        active
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-border text-[11px] text-muted-foreground">
        Gateway v1.4.2 · API 2025-11
      </div>
    </aside>
  );
}
