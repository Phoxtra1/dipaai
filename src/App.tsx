import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import OperationalTruthPage from "./pages/OperationalTruthPage";
import ChatPage from "./pages/ChatPage";
import AuthPage from "./pages/AuthPage";
import DeveloperPage from "./pages/DeveloperPage";
import ApiKeysPage from "./pages/ApiKeysPage";
import DipaPage from "./pages/DipaPage";
import SettingsPage from "./pages/SettingsPage";
import ComparePage from "./pages/ComparePage";
import SavedRunsPage from "./pages/SavedRunsPage";
import NotFound from "./pages/NotFound";
import { ProtectedRoute } from "./components/ProtectedRoute";

import { AdminLayout } from "./components/admin/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import DiAiPage from "./pages/admin/DiAiPage";
import GatewayPage from "./pages/admin/GatewayPage";
import ProvidersPage from "./pages/admin/ProvidersPage";
import ModelsPage from "./pages/admin/ModelsPage";
import OrchestrationPage from "./pages/admin/OrchestrationPage";
import PromptsPage from "./pages/admin/PromptsPage";
import ToolsPage from "./pages/admin/ToolsPage";
import ApiPage from "./pages/admin/ApiPage";
import ComponentsPage from "./pages/admin/ComponentsPage";
import DipaChatAdminPage from "./pages/admin/DipaChatAdminPage";
import MemoryPage from "./pages/admin/MemoryPage";
import AnalyticsPage from "./pages/admin/AnalyticsPage";
import MonitoringPage from "./pages/admin/MonitoringPage";
import SecurityPage from "./pages/admin/SecurityPage";
import FlagsPage from "./pages/admin/FlagsPage";
import AuditPage from "./pages/admin/AuditPage";
import SystemSettingsPage from "./pages/admin/SystemSettingsPage";
import AccessDeniedPage from "./pages/admin/AccessDeniedPage";
import DipaAdminPage from "./pages/admin/DipaAdminPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Navigate to="/" replace />} />
          <Route path="/admin/login" element={<AuthPage />} />
          <Route path="/admin/access-denied" element={<AccessDeniedPage />} />

          {/* Admin console — gated by hasAdminAccess() inside AdminLayout, not by user auth */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="" element={<AdminDashboardPage />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="di-ai" element={<DiAiPage />} />
            <Route path="gateway" element={<GatewayPage />} />
            <Route path="providers" element={<ProvidersPage />} />
            <Route path="models" element={<ModelsPage />} />
            <Route path="orchestration" element={<OrchestrationPage />} />
            <Route path="prompts" element={<PromptsPage />} />
            <Route path="tools" element={<ToolsPage />} />
            <Route path="api" element={<ApiPage />} />
            <Route path="components" element={<ComponentsPage />} />
            <Route path="dipa-chat" element={<DipaChatAdminPage />} />
            <Route path="dipa" element={<DipaAdminPage />} />
            <Route path="memory" element={<MemoryPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="monitoring" element={<MonitoringPage />} />
            <Route path="security" element={<SecurityPage />} />
            <Route path="flags" element={<FlagsPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="settings" element={<SystemSettingsPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="saved-runs" element={<SavedRunsPage />} />
            {/* unknown admin child → back to admin dashboard rather than global 404 */}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<OperationalTruthPage />} />
            <Route path="/operational-truth" element={<OperationalTruthPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/compare" element={<Navigate to="/admin/compare" replace />} />
            <Route path="/saved-runs" element={<Navigate to="/admin/saved-runs" replace />} />
            <Route path="/developer" element={<DeveloperPage />} />
            <Route path="/api-keys" element={<Navigate to="/developer" replace />} />
            <Route path="/dipa" element={<Navigate to="/admin/dipa" replace />} />
            <Route path="/settings" element={<Navigate to="/admin/settings" replace />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
