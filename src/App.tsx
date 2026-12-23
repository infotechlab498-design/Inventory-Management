import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  ALL_PROJECTS_ID,
  type ActiveProjectScope,
  type DashboardSummary,
  type EnrichedStockMovement,
  type InventoryItemSummary,
  type InventoryState,
  type LowStockAlert,
  type NavModuleId,
  type ProjectInventorySummary,
} from './types/inventory';
import { inventoryService } from './services/inventoryService';
import { loadUiPreferences, saveUiPreferences } from './services/storageService';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { ModulePlaceholder } from './pages/ModulePlaceholder';

interface LoadedViewData {
  state: InventoryState;
  summary: DashboardSummary;
  itemSummaries: InventoryItemSummary[];
  projectSummaries: ProjectInventorySummary[];
  movements: EnrichedStockMovement[];
  lowStockAlerts: LowStockAlert[];
}

export default function App() {
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    () => loadUiPreferences().sidebarCollapsed
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [viewData, setViewData] = useState<LoadedViewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async (projectScopeOverride?: ActiveProjectScope) => {
    try {
      const state = await inventoryService.getInitialState();
      const scope = projectScopeOverride ?? state.activeProjectId ?? ALL_PROJECTS_ID;

      const [summary, itemSummaries, projectSummaries, movements, lowStockAlerts] =
        await Promise.all([
          inventoryService.getDashboardSummary(scope),
          inventoryService.getInventoryByProject(scope),
          inventoryService.getProjectSummaries(),
          inventoryService.getMovements(scope),
          inventoryService.getLowStockAlerts(ALL_PROJECTS_ID),
        ]);

      setViewData({
        state: { ...state, activeProjectId: scope },
        summary,
        itemSummaries,
        projectSummaries,
        movements,
        lowStockAlerts,
      });
      setError(null);
    } catch {
      setError('Unable to initialize the inventory workspace from local storage.');
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleToggleDesktopSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      saveUiPreferences({ sidebarCollapsed: next });
      return next;
    });
  }, []);

  const handleChangeProject = useCallback(
    async (projectId: ActiveProjectScope) => {
      await inventoryService.setActiveProjectId(projectId);
      await loadWorkspaceData(projectId);
    },
    [loadWorkspaceData]
  );

  const handleResetData = useCallback(async () => {
    const freshState = await inventoryService.resetToSeedData();
    await loadWorkspaceData(freshState.activeProjectId);
  }, [loadWorkspaceData]);

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-lg p-6 text-center">
          <h1 className="text-base font-semibold text-slate-900">Initialization Error</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => handleResetData()}
            className="mt-4 h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Reset Local Data
          </button>
        </div>
      </div>
    );
  }

  if (!viewData) {
    return (
      <div className="min-h-screen bg-zinc-50 flex">
        <div className="hidden lg:block w-[256px] bg-slate-950 shrink-0" />
        <div className="flex-1 flex flex-col">
          <div className="h-16 bg-white border-b border-slate-200" />
          <div className="p-6 space-y-6 max-w-[1440px] w-full mx-auto">
            <div className="h-10 w-64 bg-slate-200/70 rounded animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-white border border-slate-200 rounded-lg animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AppLayout
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        sidebarCollapsed={sidebarCollapsed}
        onToggleDesktopSidebar={handleToggleDesktopSidebar}
        mobileDrawerOpen={mobileDrawerOpen}
        onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
        projects={viewData.state.projects}
        activeProjectId={viewData.state.activeProjectId}
        onChangeProject={handleChangeProject}
        lowStockAlerts={viewData.lowStockAlerts}
      >
        {activeModule === 'dashboard' ? (
          <Dashboard
            activeProjectId={viewData.state.activeProjectId}
            projects={viewData.state.projects}
            summary={viewData.summary}
            itemSummaries={viewData.itemSummaries}
            projectSummaries={viewData.projectSummaries}
            movements={viewData.movements}
            onSelectProject={handleChangeProject}
            onNavigate={setActiveModule}
          />
        ) : (
          <ModulePlaceholder
            moduleId={activeModule}
            activeProjectId={viewData.state.activeProjectId}
            state={viewData.state}
            storageInfo={inventoryService.getStorageInfo()}
            onSelectProject={handleChangeProject}
            onNavigate={setActiveModule}
            onResetData={handleResetData}
          />
        )}
      </AppLayout>
    </MotionConfig>
  );
}
