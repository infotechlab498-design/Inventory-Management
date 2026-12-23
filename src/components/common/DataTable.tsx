import { useAutoAnimate } from '@formkit/auto-animate/react';
import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  ariaLabel: string;
  dense?: boolean;
  caption?: string;
}

const ALIGN_CLASSES: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

export function DataTable<T>({
  columns,
  data,
  rowKey,
  emptyTitle = 'No matching records',
  emptyDescription = 'Adjust your active project scope or filter criteria to inspect records.',
  emptyAction,
  ariaLabel,
  dense = false,
  caption,
}: DataTableProps<T>) {
  const [tbodyRef] = useAutoAnimate<HTMLTableSectionElement>({ duration: 180 });

  if (data.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const cellPadding = dense ? 'px-4 py-2.5' : 'px-4 py-3';

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm" aria-label={ariaLabel}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`${cellPadding} text-xs font-semibold text-slate-600 whitespace-nowrap ${
                  ALIGN_CLASSES[col.align ?? 'left']
                } ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={tbodyRef} className="divide-y divide-slate-100 bg-white">
          {data.map((row) => (
            <tr
              key={rowKey(row)}
              className="hover:bg-zinc-50/90 transition-colors"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`${cellPadding} align-middle ${
                    ALIGN_CLASSES[col.align ?? 'left']
                  } ${col.className ?? ''}`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
