import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export type StatTone = 'neutral' | 'emerald' | 'amber' | 'rose';

interface StatCardProps {
  label: string;
  value: string;
  helperText?: string;
  icon: LucideIcon;
  tone?: StatTone;
  testId?: string;
}

const ICON_TONE_CLASSES: Record<StatTone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
};

const VALUE_TONE_CLASSES: Record<StatTone, string> = {
  neutral: 'text-slate-900',
  emerald: 'text-slate-900',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
};

export function StatCard({
  label,
  value,
  helperText,
  icon: Icon,
  tone = 'neutral',
  testId,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      data-testid={testId}
      className="bg-white border border-slate-200 rounded-lg p-4.5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-slate-600 leading-snug">{label}</span>
        <span
          className={`inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-md ${ICON_TONE_CLASSES[tone]}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" strokeWidth={1.85} />
        </span>
      </div>

      <div>
        <div
          className={`font-mono text-xl xl:text-[21px] font-semibold tracking-tight tabular-nums leading-tight ${VALUE_TONE_CLASSES[tone]}`}
        >
          {value}
        </div>
        {helperText && (
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">{helperText}</p>
        )}
      </div>
    </motion.div>
  );
}
