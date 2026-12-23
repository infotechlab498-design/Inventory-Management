import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  ActiveProjectScope,
  LowStockAlert,
  NavModuleId,
  Project,
} from '../../types/inventory';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppLayoutProps {
  activeModule: NavModuleId;
  onSelectModule: (moduleId: NavModuleId) => void;
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  mobileDrawerOpen: boolean;
  onOpenMobileDrawer: () => void;
  onCloseMobileDrawer: () => void;
  projects: Project[];
  activeProjectId: ActiveProjectScope;
  onChangeProject: (projectId: ActiveProjectScope) => void;
  lowStockAlerts: LowStockAlert[];
  children: ReactNode;
}

export function AppLayout({
  activeModule,
  onSelectModule,
  sidebarCollapsed,
  onToggleDesktopSidebar,
  mobileDrawerOpen,
  onOpenMobileDrawer,
  onCloseMobileDrawer,
  projects,
  activeProjectId,
  onChangeProject,
  lowStockAlerts,
  children,
}: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-zinc-50 text-slate-900 flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        collapsed={sidebarCollapsed}
        onToggleCollapse={onToggleDesktopSidebar}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={onCloseMobileDrawer}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding-left] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]'
        }`}
      >
        <Topbar
          activeModule={activeModule}
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={onToggleDesktopSidebar}
          onOpenMobileDrawer={onOpenMobileDrawer}
          projects={projects}
          activeProjectId={activeProjectId}
          onChangeProject={onChangeProject}
          lowStockAlerts={lowStockAlerts}
          onNavigate={onSelectModule}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeModule}-${activeProjectId}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
