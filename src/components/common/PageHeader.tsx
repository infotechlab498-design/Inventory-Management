import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  contextLabel?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, contextLabel, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
      <div className="min-w-0">
        {contextLabel && (
          <p className="text-xs font-medium text-slate-500 mb-1 truncate">{contextLabel}</p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>
      )}
    </div>
  );
}
