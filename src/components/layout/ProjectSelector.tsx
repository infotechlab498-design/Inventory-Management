import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Globe2, Building2 } from 'lucide-react';
import { ALL_PROJECTS_ID, type ActiveProjectScope, type Project } from '../../types/inventory';

interface ProjectSelectorProps {
  projects: Project[];
  activeProjectId: ActiveProjectScope;
  onChange: (projectId: ActiveProjectScope) => void;
}

export function ProjectSelector({
  projects,
  activeProjectId,
  onChange,
}: ProjectSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedProject = projects.find((p) => p.projectId === activeProjectId);
  const displayLabel = selectedProject
    ? `${selectedProject.projectCode}: ${selectedProject.projectName}`
    : 'All Projects (Consolidated View)';

  const compactLabel = selectedProject
    ? `${selectedProject.projectCode}`
    : 'All Projects';

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = (id: ActiveProjectScope) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Active project: ${displayLabel}`}
        data-testid="project-selector-button"
        className="flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 hover:border-slate-300 text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
      >
        {selectedProject ? (
          <Building2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
        ) : (
          <Globe2 className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
        )}
        <span className="text-xs font-medium text-slate-500 hidden xl:inline">Project:</span>
        <span className="text-xs font-semibold text-slate-900 hidden sm:inline max-w-[210px] truncate">
          {displayLabel}
        </span>
        <span className="text-xs font-semibold text-slate-900 sm:hidden">
          {compactLabel}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            role="listbox"
            aria-label="Select active project"
            className="fixed left-3 right-3 top-[68px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-1.5 sm:w-[320px] rounded-lg border border-slate-200 bg-white shadow-lg py-1.5 z-50"
          >
            <div className="px-3 py-1.5 border-b border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 tracking-wide">
                Global Active Project Context
              </p>
            </div>

            <button
              type="button"
              role="option"
              aria-selected={activeProjectId === ALL_PROJECTS_ID}
              onClick={() => handleSelect(ALL_PROJECTS_ID)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                activeProjectId === ALL_PROJECTS_ID
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-700 hover:bg-zinc-50'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Globe2 className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    All Projects (Consolidated View)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Read-only rollup · GRN/GIN disabled
                  </div>
                </div>
              </div>
              {activeProjectId === ALL_PROJECTS_ID && (
                <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              )}
            </button>

            <div className="my-1 border-t border-slate-100" />

            {projects.map((project) => {
              const isSelected = activeProjectId === project.projectId;
              return (
                <button
                  key={project.projectId}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(project.projectId)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/70 text-slate-900'
                      : 'text-slate-700 hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Building2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        isSelected ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        <span className="font-mono">{project.projectCode}</span>: {project.projectName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {project.location}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
