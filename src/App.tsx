import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { applyTheme, getPreferences } from "./services/settingsService";

import HomePage from "./pages/HomePage";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import ChatPage from "./pages/ChatPage";
import DeveloperPage from "./pages/DeveloperPage";
import ApiKeysPage from "./pages/ApiKeysPage";
import DipaPage from "./pages/DipaPage";
import SettingsPage from "./pages/SettingsPage";
import ComparePage from "./pages/ComparePage";
import SavedRunsPage from "./pages/SavedRunsPage";
import LibraryPage from "./pages/LibraryPage";
import ImagesPage from "./pages/ImagesPage";
import ScheduledPage from "./pages/ScheduledPage";
import CustomizePage from "./pages/CustomizePage";
import NotebookPage from "./pages/NotebookPage";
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

const App = () => {
  useEffect(() => {
    applyTheme(getPreferences().theme);
  }, []);

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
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
            <Route path="api-keys" element={<ApiKeysPage />} />
            {/* unknown admin child → back to admin dashboard rather than global 404 */}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/home" element={<HomePage />} />
            <Route path="/dashboard" element={<Navigate to="/home" replace />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/images" element={<ImagesPage />} />
            <Route path="/scheduled" element={<ScheduledPage />} />
            <Route path="/customize" element={<CustomizePage />} />
            <Route path="/notebooks/:id" element={<NotebookPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/saved-runs" element={<SavedRunsPage />} />
            <Route path="/developer" element={<DeveloperPage />} />
            <Route path="/api-keys" element={<ApiKeysPage />} />
            <Route path="/dipa" element={<DipaPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
