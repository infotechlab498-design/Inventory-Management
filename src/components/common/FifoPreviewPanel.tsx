import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Layers } from 'lucide-react';
import {
  ALL_PROJECTS_ID,
  type ActiveProjectScope,
  type FifoPreviewResult,
  type InventoryBatch,
  type Item,
  type Project,
  type UnitOfMeasure,
} from '../../types/inventory';
import { inventoryService } from '../../services/inventoryService';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import { DataTable, type DataTableColumn } from './DataTable';

interface FifoPreviewPanelProps {
  activeProjectId: ActiveProjectScope;
  projects: Project[];
  items: Item[];
  unitsOfMeasure: UnitOfMeasure[];
  onSelectProject: (projectId: string) => void;
}

export function FifoPreviewPanel({
  activeProjectId,
  projects,
  items,
  unitsOfMeasure,
  onSelectProject,
}: FifoPreviewPanelProps) {
  const isConsolidated = activeProjectId === ALL_PROJECTS_ID;
  const [selectedItemId, setSelectedItemId] = useState<string>('itm-cable');
  const [issueQty, setIssueQty] = useState<string>('120');
  const [preview, setPreview] = useState<FifoPreviewResult | null>(null);
  const [eligibleBatches, setEligibleBatches] = useState<InventoryBatch[]>([]);

  const uomMap = new Map(unitsOfMeasure.map((u) => [u.uomId, u.abbreviation]));
  const selectedItem = items.find((i) => i.itemId === selectedItemId);
  const selectedUom = selectedItem ? uomMap.get(selectedItem.uomId) ?? 'unit' : 'unit';
  const activeProject = projects.find((p) => p.projectId === activeProjectId);

  useEffect(() => {
    let cancelled = false;
    async function runPreview() {
      const [result, batches] = await Promise.all([
        inventoryService.calculateFifoPreview(activeProjectId, selectedItemId, issueQty),
        isConsolidated
          ? Promise.resolve([])
          : inventoryService.getEligibleBatches(activeProjectId, selectedItemId),
      ]);
      if (!cancelled) {
        setPreview(result);
        setEligibleBatches(batches);
      }
    }
    runPreview();
    return () => {
      cancelled = true;
    };
  }, [activeProjectId, selectedItemId, issueQty, isConsolidated]);

  const batchColumns: DataTableColumn<InventoryBatch>[] = [
    {
      key: 'grn',
      header: 'GRN Reference',
      render: (b) => <span className="font-mono font-medium text-slate-900">{b.grnNumber}</span>,
    },
    {
      key: 'date',
      header: 'Purchase Date',
      render: (b) => <span className="text-slate-600 tabular-nums">{formatDate(b.purchaseDate)}</span>,
    },
    {
      key: 'batchId',
      header: 'Batch ID',
      render: (b) => <span className="font-mono text-xs text-slate-500">{b.batchId}</span>,
    },
    {
      key: 'unitCost',
      header: 'Unit Cost',
      align: 'right',
      render: (b) => (
        <span className="font-mono tabular-nums text-slate-900">{formatCurrency(b.unitCost)}</span>
      ),
    },
    {
      key: 'remainingQty',
      header: 'Remaining Qty',
      align: 'right',
      render: (b) => (
        <span className="font-mono tabular-nums font-medium text-emerald-700">
          {formatQuantity(b.remainingQty)} {selectedUom}
        </span>
      ),
    },
  ];

  const consumptionColumns = [
    {
      key: 'grnNumber',
      header: 'GRN Source',
      render: (c: FifoPreviewResult['consumptions'][number]) => (
        <span className="font-mono font-medium text-slate-900">{c.grnNumber}</span>
      ),
    },
    {
      key: 'purchaseDate',
      header: 'Purchase Date',
      render: (c: FifoPreviewResult['consumptions'][number]) => (
        <span className="text-slate-600 tabular-nums">{formatDate(c.purchaseDate)}</span>
      ),
    },
    {
      key: 'quantityToConsume',
      header: 'Qty Consumed',
      align: 'right' as const,
      render: (c: FifoPreviewResult['consumptions'][number]) => (
        <span className="font-mono tabular-nums text-rose-700 font-medium">
          -{formatQuantity(c.quantityToConsume)} {selectedUom}
        </span>
      ),
    },
    {
      key: 'unitCost',
      header: 'Layer Unit Cost',
      align: 'right' as const,
      render: (c: FifoPreviewResult['consumptions'][number]) => (
        <span className="font-mono tabular-nums text-slate-700">{formatCurrency(c.unitCost)}</span>
      ),
    },
    {
      key: 'totalCost',
      header: 'Line FIFO Cost',
      align: 'right' as const,
      render: (c: FifoPreviewResult['consumptions'][number]) => (
        <span className="font-mono tabular-nums font-semibold text-slate-900">
          {formatCurrency(c.totalCost)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-700">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                FIFO Cost Layer Preview Calculator
              </h2>
              <p className="text-xs text-slate-500">
                Non-mutating simulation using decimal.js precision · Oldest purchase date consumed first
              </p>
            </div>
          </div>
          {activeProject && (
            <span className="text-xs font-medium text-slate-600 font-mono">
              {activeProject.projectCode}: {activeProject.projectName}
            </span>
          )}
        </div>

        {isConsolidated ? (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-amber-900">
                  Single project selection required for FIFO preview
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  Cost layers are strictly isolated by project. Consolidated All Projects view never merges batch layers across sites.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {projects.map((p) => (
                <button
                  key={p.projectId}
                  type="button"
                  onClick={() => onSelectProject(p.projectId)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-amber-300 text-amber-900 hover:bg-amber-100/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {p.projectCode}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="fifo-preview-item"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Material Item
                </label>
                <select
                  id="fifo-preview-item"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-500"
                >
                  {items.map((item) => (
                    <option key={item.itemId} value={item.itemId}>
                      {item.itemCode} — {item.itemName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fifo-preview-qty"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Simulated Issue Quantity ({selectedUom})
                </label>
                <input
                  id="fifo-preview-qty"
                  type="text"
                  inputMode="decimal"
                  value={issueQty}
                  onChange={(e) => setIssueQty(e.target.value)}
                  placeholder="e.g. 120"
                  className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-500"
                />
              </div>

              <div className="flex flex-col justify-end">
                <div className="h-10 px-3 rounded-md bg-zinc-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Available Stock</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatQuantity(preview?.availableQty ?? '0')} {selectedUom}
                  </span>
                </div>
              </div>
            </div>

            {preview && (
              <div className="mt-5">
                {preview.error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                  >
                    <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{preview.error}</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span>
                        Valid FIFO issuance · No inventory records mutated
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                      <div className="border border-slate-200 rounded-lg p-3.5 bg-zinc-50/70">
                        <p className="text-xs text-slate-500">Total FIFO Issue Cost</p>
                        <p
                          data-testid="fifo-total-cost"
                          className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900"
                        >
                          {formatCurrency(preview.totalCost)}
                        </p>
                      </div>
                      <div className="border border-slate-200 rounded-lg p-3.5 bg-zinc-50/70">
                        <p className="text-xs text-slate-500">Weighted Average Unit Cost</p>
                        <p
                          data-testid="fifo-avg-cost"
                          className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900"
                        >
                          {formatCurrency(preview.averageUnitCost)}
                        </p>
                      </div>
                      <div className="border border-slate-200 rounded-lg p-3.5 bg-zinc-50/70">
                        <p className="text-xs text-slate-500">Projected Remaining Stock</p>
                        <p
                          data-testid="fifo-remaining-qty"
                          className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700"
                        >
                          {formatQuantity(preview.remainingQty)} {selectedUom}
                        </p>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                        <h3 className="text-xs font-semibold text-slate-700">
                          Batch Consumption Breakdown (Oldest First)
                        </h3>
                      </div>
                      <DataTable
                        ariaLabel="FIFO batch consumption breakdown"
                        columns={consumptionColumns}
                        data={preview.consumptions}
                        rowKey={(c) => c.batchId}
                        dense
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {!isConsolidated && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Active Batch Queue — {selectedItem?.itemName}
              </h3>
              <p className="text-xs text-slate-500">
                Sorted by purchase date ASC, created timestamp ASC, batch ID ASC
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
              {eligibleBatches.length} {eligibleBatches.length === 1 ? 'batch' : 'batches'}
            </span>
          </div>
          <DataTable
            ariaLabel="Eligible FIFO batches queue"
            columns={batchColumns}
            data={eligibleBatches}
            rowKey={(b) => b.batchId}
            emptyTitle="No active batches in this project"
            emptyDescription="This project currently holds no remaining stock layers for the selected item."
          />
        </div>
      )}
    </div>
  );
}
