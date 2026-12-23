import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { BRAND_ICON, NAV_ITEMS, NAV_SECTIONS } from '../../config/navigation';
import type { NavModuleId } from '../../types/inventory';

interface SidebarProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarContentProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  isMobile?: boolean;
}

function SidebarContent({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  isMobile = false,
}: SidebarContentProps) {
  const BrandIcon = BRAND_ICON;
  const showLabels = isMobile || !collapsed;

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-300 border-r border-slate-800/80 select-none">
      {/* Brand header */}
      <div
        className={`h-16 flex items-center border-b border-slate-800/80 shrink-0 ${
          showLabels ? 'justify-between px-4' : 'justify-center px-2'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-slate-900 border border-slate-700/80 flex items-center justify-center text-emerald-500 shrink-0">
            <BrandIcon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          </div>
          {showLabels && (
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-wider text-white leading-tight whitespace-nowrap">
                STORECORE
              </div>
              <div className="text-[11px] text-slate-400 leading-tight truncate mt-0.5">
                Project Inventory Management
              </div>
            </div>
          )}
        </div>

        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="h-9 w-9 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2.5 space-y-5"
      >
        {NAV_SECTIONS.map((section) => {
          const items = NAV_ITEMS.filter((item) => item.section === section.id);
          return (
            <div key={section.id}>
              {showLabels ? (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500">
                  {section.label}
                </div>
              ) : (
                <div className="mx-auto mb-2 h-px w-6 bg-slate-800" aria-hidden="true" />
              )}

              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeModule === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectModule(item.id);
                          if (isMobile && onCloseMobile) onCloseMobile();
                        }}
                        title={!showLabels ? item.label : undefined}
                        aria-label={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center rounded-md text-[13px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                          showLabels ? 'gap-2.5 px-2.5 py-2' : 'justify-center p-2.5'
                        } ${
                          isActive
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                          strokeWidth={isActive ? 2.1 : 1.75}
                          aria-hidden="true"
                        />
                        {showLabels && (
                          <span className="truncate whitespace-nowrap">{item.label}</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Desktop collapse footer button */}
      {!isMobile && onToggleCollapse && (
        <div className="border-t border-slate-800/80 p-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`w-full flex items-center rounded-md py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition-colors cursor-pointer ${
              showLabels ? 'justify-between px-2.5' : 'justify-center px-2'
            }`}
          >
            {showLabels && <span className="whitespace-nowrap">Collapse Sidebar</span>}
            {collapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {/* Desktop / Tablet fixed sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <SidebarContent
          activeModule={activeModule}
          onSelectModule={onSelectModule}
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {/* Mobile slide-out navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation drawer">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-[272px] max-w-[85vw] shadow-2xl"
            >
              <SidebarContent
                activeModule={activeModule}
                onSelectModule={onSelectModule}
                collapsed={false}
                onCloseMobile={onCloseMobile}
                isMobile
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
