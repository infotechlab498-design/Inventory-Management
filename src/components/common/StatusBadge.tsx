export type StatusVariant =
  | 'Active'
  | 'Inactive'
  | 'Healthy'
  | 'Low Stock'
  | 'Out of Stock'
  | 'GRN'
  | 'GIN'
  | 'RETURN'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'ADJUSTMENT';

interface StatusBadgeProps {
  variant: StatusVariant;
  label?: string;
}

const VARIANT_STYLES: Record<StatusVariant, string> = {
  Active: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  Healthy: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  Inactive: 'text-slate-600 bg-slate-100 border-slate-200',
  'Low Stock': 'text-amber-700 bg-amber-50 border-amber-200/80',
  'Out of Stock': 'text-rose-700 bg-rose-50 border-rose-200/80',
  GRN: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  TRANSFER_IN: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  RETURN: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  GIN: 'text-rose-700 bg-rose-50 border-rose-200/80',
  TRANSFER_OUT: 'text-rose-700 bg-rose-50 border-rose-200/80',
  ADJUSTMENT: 'text-amber-700 bg-amber-50 border-amber-200/80',
};

const DEFAULT_LABELS: Record<StatusVariant, string> = {
  Active: 'Active',
  Inactive: 'Inactive',
  Healthy: 'In Stock',
  'Low Stock': 'Low Stock',
  'Out of Stock': 'Out of Stock',
  GRN: 'GRN · In',
  GIN: 'GIN · Out',
  RETURN: 'Return · In',
  TRANSFER_IN: 'Transfer · In',
  TRANSFER_OUT: 'Transfer · Out',
  ADJUSTMENT: 'Adjustment',
};

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${VARIANT_STYLES[variant]}`}
    >
      {label ?? DEFAULT_LABELS[variant]}
    </span>
  );
}
