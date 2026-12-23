import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpFromLine,
  Building2,
  FolderKanban,
  Info,
  Search,
  Wallet,
} from 'lucide-react';
import {
  ALL_PROJECTS_ID,
  type ActiveProjectScope,
  type DashboardSummary,
  type EnrichedStockMovement,
  type InventoryItemSummary,
  type MovementType,
  type NavModuleId,
  type Project,
  type ProjectInventorySummary,
} from '../types/inventory';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  formatPercent,
  formatQuantity,
} from '../utils/formatters';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { PageHeader } from '../components/common/PageHeader';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';

interface DashboardProps {
  activeProjectId: ActiveProjectScope;
  projects: Project[];
  summary: DashboardSummary;
  itemSummaries: InventoryItemSummary[];
  projectSummaries: ProjectInventorySummary[];
  movements: EnrichedStockMovement[];
  onSelectProject: (projectId: ActiveProjectScope) => void;
  onNavigate: (moduleId: NavModuleId) => void;
}

type MovementFilter = 'ALL' | Extract<MovementType, 'GRN' | 'GIN' | 'RETURN'>;

const MOVEMENT_FILTERS: { id: MovementFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'GRN', label: 'GRN (In)' },
  { id: 'GIN', label: 'GIN (Out)' },
  { id: 'RETURN', label: 'Returns' },
];

export function Dashboard({
  activeProjectId,
  projects,
  summary,
  itemSummaries,
  projectSummaries,
  movements,
  onSelectProject,
  onNavigate,
}: DashboardProps) {
  const [movementFilter, setMovementFilter] = useState<MovementFilter>('ALL');
  const [movementSearch, setMovementSearch] = useState('');

  const isConsolidated = activeProjectId === ALL_PROJECTS_ID;
  const activeProject = projects.find((p) => p.projectId === activeProjectId);

  const contextLabel = activeProject
    ? `${activeProject.projectCode} · ${activeProject.projectName} · ${activeProject.location}`
    : 'All Projects · Consolidated Reporting View';

  const currentMonthLabel = new Date().toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  const filteredMovements = useMemo(() => {
    const query = movementSearch.trim().toLowerCase();
    return movements.filter((m) => {
      if (movementFilter !== 'ALL' && m.movementType !== movementFilter) {
        return false;
      }
      if (!query) return true;
      return (
        m.referenceNumber.toLowerCase().includes(query) ||
        m.itemName.toLowerCase().includes(query) ||
        m.itemCode.toLowerCase().includes(query) ||
        m.projectCode.toLowerCase().includes(query) ||
        m.remarks.toLowerCase().includes(query)
      );
    });
  }, [movements, movementFilter, movementSearch]);

  const inventoryColumns: DataTableColumn<InventoryItemSummary>[] = [
    {
      key: 'item',
      header: 'Material Item',
      render: (item) => (
        <div className="min-w-[160px]">
          <div className="font-medium text-slate-900">{item.itemName}</div>
          <div className="text-xs text-slate-500 font-mono">
            {item.itemCode} · {item.categoryName}
          </div>
        </div>
      ),
    },
    {
      key: 'availableQty',
      header: 'On Hand',
      align: 'right',
      render: (item) => (
        <span className="font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
          {formatQuantity(item.availableQty)} {item.uomAbbreviation}
        </span>
      ),
    },
    {
      key: 'reorderLevel',
      header: 'Reorder Lvl',
      align: 'right',
      render: (item) => (
        <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {formatQuantity(item.reorderLevel)} {item.uomAbbreviation}
        </span>
      ),
    },
    {
      key: 'batches',
      header: 'FIFO Batches',
      align: 'right',
      render: (item) => (
        <span className="font-mono tabular-nums text-slate-600">{item.activeBatchCount}</span>
      ),
    },
    {
      key: 'avgCost',
      header: 'Avg Unit Cost',
      align: 'right',
      render: (item) => (
        <span className="font-mono tabular-nums text-slate-700 whitespace-nowrap">
          {formatCurrency(item.averageUnitCost)}
        </span>
      ),
    },
    {
      key: 'fifoValue',
      header: 'FIFO Asset Value',
      align: 'right',
      render: (item) => (
        <span className="font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
          {formatCurrency(item.fifoValue)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (item) => {
        if (item.isOutOfStock) return <StatusBadge variant="Out of Stock" />;
        if (item.isLowStock) return <StatusBadge variant="Low Stock" />;
        return <StatusBadge variant="Healthy" />;
      },
    },
  ];

  const movementColumns: DataTableColumn<EnrichedStockMovement>[] = [
    {
      key: 'date',
      header: 'Date',
      render: (m) => (
        <span className="text-slate-600 tabular-nums whitespace-nowrap">
          {formatDate(m.movementDate)}
        </span>
      ),
    },
    {
      key: 'reference',
      header: 'Reference',
      render: (m) => (
        <span className="font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
          {m.referenceNumber}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Movement',
      render: (m) => <StatusBadge variant={m.movementType} />,
    },
    {
      key: 'project',
      header: 'Project',
      render: (m) => (
        <span className="text-xs font-mono text-slate-600 whitespace-nowrap">
          {m.projectCode}
        </span>
      ),
    },
    {
      key: 'item',
      header: 'Material',
      render: (m) => (
        <div className="min-w-[150px]">
          <div className="font-medium text-slate-900">{m.itemName}</div>
          <div className="text-xs text-slate-500 truncate max-w-[240px]">{m.remarks}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      align: 'right',
      render: (m) => {
        const isOut = m.movementType === 'GIN' || m.movementType === 'TRANSFER_OUT';
        return (
          <span
            className={`font-mono tabular-nums font-medium whitespace-nowrap ${
              isOut ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {isOut ? '-' : '+'}
            {formatQuantity(m.quantity)} {m.uomAbbreviation}
          </span>
        );
      },
    },
    {
      key: 'unitCost',
      header: 'Unit Cost',
      align: 'right',
      render: (m) => (
        <span className="font-mono tabular-nums text-slate-600 whitespace-nowrap">
          {formatCurrency(m.unitCost)}
        </span>
      ),
    },
    {
      key: 'totalValue',
      header: 'Total Value',
      align: 'right',
      render: (m) => (
        <span className="font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
          {formatCurrency(m.totalValue)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        contextLabel={contextLabel}
        title={activeProject ? `${activeProject.projectName} Store` : 'Inventory Operations Overview'}
        subtitle={
          activeProject
            ? 'Live FIFO inventory balances, reorder alerts, and ledger movements isolated to this project.'
            : 'Consolidated FIFO asset valuation across all construction sites. Select a single project to run issuance or GRN operations.'
        }
        actions={
          <button
            type="button"
            onClick={() => onNavigate('fifo-valuation')}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open FIFO Preview
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        }
      />

      {isConsolidated && (
        <div
          role="note"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-900">Consolidated Reporting Mode:</strong>{' '}
              Goods Received (GRN) and Goods Issued (GIN) are locked until a specific construction project is selected.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectProject('prj-101')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            Switch to PRJ-101
          </button>
        </div>
      )}

      {/* Four KPI Cards */}
      <section aria-label="Key inventory metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Inventory Asset Value"
          value={formatCurrency(summary.totalInventoryValue)}
          helperText={`${summary.totalActiveBatches} active FIFO cost layers · ${formatQuantity(summary.totalStockUnits)} total units`}
          icon={Wallet}
          tone="emerald"
          testId="kpi-total-value"
        />
        <StatCard
          label="Active Projects"
          value={String(summary.activeProjectsCount)}
          helperText={
            isConsolidated
              ? `${summary.totalProjectsCount} total registered construction sites`
              : `Scoped to ${activeProject?.projectCode ?? 'selected site'}`
          }
          icon={FolderKanban}
          tone="neutral"
          testId="kpi-active-projects"
        />
        <StatCard
          label="Low Stock Items"
          value={String(summary.lowStockItemsCount)}
          helperText={
            summary.lowStockItemsCount > 0
              ? 'Below configured reorder threshold'
              : 'All tracked materials adequately stocked'
          }
          icon={AlertTriangle}
          tone={summary.lowStockItemsCount > 0 ? 'amber' : 'emerald'}
          testId="kpi-low-stock"
        />
        <StatCard
          label="Monthly Material Issued"
          value={`${formatQuantity(summary.monthlyMaterialIssuedQty)} units`}
          helperText={`${currentMonthLabel} · ${formatCurrencyCompact(summary.monthlyMaterialIssuedValue)} issued`}
          icon={ArrowUpFromLine}
          tone="rose"
          testId="kpi-monthly-issued"
        />
      </section>

      {/* Inventory Summary (Full width so all columns fit cleanly without clipping) */}
      <section
        aria-label="Inventory summary"
        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Inventory Summary</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isConsolidated
                ? 'Aggregated stock quantities and FIFO asset values across all sites'
                : `Project-isolated FIFO balances for ${activeProject?.projectCode}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inventory-overview')}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            View module
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
        <DataTable
          ariaLabel="Inventory summary by item"
          columns={inventoryColumns}
          data={itemSummaries}
          rowKey={(item) => item.itemId}
          dense
        />
      </section>

      {/* Project Inventory Summary (3-column balanced card grid) */}
      <section aria-label="Project inventory summary" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Project Inventory Summary</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any construction site card to isolate the workspace to that project
            </p>
          </div>
          {!isConsolidated && (
            <button
              type="button"
              onClick={() => onSelectProject(ALL_PROJECTS_ID)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              Show all projects
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {projectSummaries.map((proj) => {
            const isSelected = activeProjectId === proj.projectId;
            return (
              <button
                key={proj.projectId}
                type="button"
                onClick={() => onSelectProject(isSelected ? ALL_PROJECTS_ID : proj.projectId)}
                className={`text-left rounded-lg border p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'bg-emerald-50/40 border-emerald-400'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-zinc-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{proj.projectCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{proj.activeBatchCount} batches</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1 truncate">
                      {proj.projectName}
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{proj.location}</p>
                  </div>
                  <StatusBadge
                    variant={proj.lowStockCount > 0 ? 'Low Stock' : 'Active'}
                    label={
                      proj.lowStockCount > 0
                        ? `${proj.lowStockCount} Low`
                        : 'Healthy'
                    }
                  />
                </div>

                <div className="flex items-baseline justify-between gap-2 pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-[11px] text-slate-500">FIFO Asset Value</span>
                    <div className="font-mono text-base font-semibold tabular-nums text-slate-900">
                      {formatCurrency(proj.inventoryValue)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500">of Budget</span>
                    <div className="font-mono text-xs font-medium tabular-nums text-slate-600">
                      {formatPercent(proj.budgetUtilizationPct)}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Stock Movements */}
      <section
        aria-label="Recent stock movements"
        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent Stock Movements</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredMovements.length} ledger{' '}
              {filteredMovements.length === 1 ? 'entry' : 'entries'} shown
              {activeProject ? ` for ${activeProject.projectCode}` : ' across all projects'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              {MOVEMENT_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMovementFilter(tab.id)}
                  aria-pressed={movementFilter === tab.id}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    movementFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search
                className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={movementSearch}
                onChange={(e) => setMovementSearch(e.target.value)}
                placeholder="Filter reference or item..."
                aria-label="Filter stock movements"
                className="h-8.5 w-full sm:w-[220px] pl-8 pr-3 rounded-md border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
              />
            </div>
          </div>
        </div>

        <DataTable
          ariaLabel="Recent stock movements ledger"
          columns={movementColumns}
          data={filteredMovements}
          rowKey={(m) => m.movementId}
          emptyTitle="No stock movements match"
          emptyDescription="Clear your search query or change the movement type filter to view entries."
          emptyAction={
            (movementFilter !== 'ALL' || movementSearch !== '') ? (
              <button
                type="button"
                onClick={() => {
                  setMovementFilter('ALL');
                  setMovementSearch('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      </section>
    </div>
  );
}
