import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserCheck,
} from 'lucide-react';
import { NAV_ITEMS_BY_ID, NAV_SECTIONS } from '../../config/navigation';
import type {
  ActiveProjectScope,
  LowStockAlert,
  NavModuleId,
  Project,
} from '../../types/inventory';
import { formatQuantity } from '../../utils/formatters';
import { ProjectSelector } from './ProjectSelector';

interface TopbarProps {
  activeModule: NavModuleId;
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileDrawer: () => void;
  projects: Project[];
  activeProjectId: ActiveProjectScope;
  onChangeProject: (projectId: ActiveProjectScope) => void;
  lowStockAlerts: LowStockAlert[];
  onNavigate: (moduleId: NavModuleId) => void;
}

export function Topbar({
  activeModule,
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileDrawer,
  projects,
  activeProjectId,
  onChangeProject,
  lowStockAlerts,
  onNavigate,
}: TopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const currentNav = NAV_ITEMS_BY_ID[activeModule];
  const currentSection = NAV_SECTIONS.find((s) => s.id === currentNav.section);
  const sectionLabel = currentSection
    ? currentSection.label.charAt(0) + currentSection.label.slice(1).toLowerCase()
    : '';

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
      {/* Left: Sidebar toggle + Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation menu"
          className="lg:hidden h-9 w-9 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-zinc-50 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-9 w-9 rounded-md border border-slate-200 items-center justify-center text-slate-600 hover:bg-zinc-50 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0 flex items-center gap-1.5 text-sm">
          <span className="hidden md:inline text-slate-400 font-medium truncate whitespace-nowrap">
            {sectionLabel}
          </span>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
            {currentNav.label}
          </span>
        </nav>
      </div>

      {/* Right: Global Project Selector + Notifications + Profile */}
      <div className="flex items-center gap-2 shrink-0">
        <ProjectSelector
          projects={projects}
          activeProjectId={activeProjectId}
          onChange={onChangeProject}
        />

        {/* Notifications dropdown */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Low stock notifications (${lowStockAlerts.length})`}
            aria-expanded={notifOpen}
            className="relative h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 hover:border-slate-300 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {lowStockAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-600 text-white font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none">
                {lowStockAlerts.length}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-1.5 w-[310px] max-w-[90vw] rounded-lg border border-slate-200 bg-white shadow-lg z-50 overflow-hidden"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">Reorder Alerts · All Sites</span>
                  <span className="text-[11px] font-mono text-amber-700 tabular-nums whitespace-nowrap">
                    {lowStockAlerts.length} active
                  </span>
                </div>

                {lowStockAlerts.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    All tracked items are at or above reorder level.
                  </div>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {lowStockAlerts.map((alert) => (
                      <li key={alert.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeProject(alert.projectId);
                            onNavigate('inventory-overview');
                            setNotifOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-zinc-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                        >
                          <AlertTriangle
                            className="h-4 w-4 text-amber-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {alert.itemName}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {alert.projectCode} · {formatQuantity(alert.availableQty)}{' '}
                              {alert.uomAbbreviation} remaining (reorder{' '}
                              {formatQuantity(alert.reorderLevel)})
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User profile menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="User profile menu"
            aria-expanded={profileOpen}
            className="h-9 w-9 md:w-auto md:pl-1.5 md:pr-2.5 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 hover:border-slate-300 flex items-center justify-center md:justify-start gap-2 transition-colors cursor-pointer shrink-0"
          >
            <span className="h-6 w-6 rounded-md bg-slate-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              SM
            </span>
            <span className="hidden md:inline text-xs font-semibold text-slate-900 whitespace-nowrap">
              Store Manager
            </span>
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-1.5 w-60 rounded-lg border border-slate-200 bg-white shadow-lg z-50 overflow-hidden py-1.5"
              >
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">Store Manager</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Central Inventory Control
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('fifo-valuation');
                    setProfileOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-zinc-50 flex items-center gap-2 cursor-pointer"
                >
                  <UserCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  FIFO Valuation Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-zinc-50 flex items-center gap-2 cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Workspace Settings
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
