import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Database,
  HardDrive,
  RotateCcw,
} from 'lucide-react';
import { NAV_ITEMS_BY_ID } from '../config/navigation';
import {
  ALL_PROJECTS_ID,
  type ActiveProjectScope,
  type Category,
  type InventoryState,
  type Item,
  type NavModuleId,
  type Project,
  type Store,
  type Supplier,
  type UnitOfMeasure,
} from '../types/inventory';
import { formatCurrency } from '../utils/formatters';
import { PageHeader } from '../components/common/PageHeader';
import { FifoPreviewPanel } from '../components/common/FifoPreviewPanel';
import { StatusBadge } from '../components/common/StatusBadge';
import { DataTable } from '../components/common/DataTable';

interface ModulePlaceholderProps {
  moduleId: NavModuleId;
  activeProjectId: ActiveProjectScope;
  state: InventoryState;
  storageInfo: {
    storageKey: string;
    schemaVersion: number;
    sizeBytes: number;
  };
  onSelectProject: (projectId: ActiveProjectScope) => void;
  onNavigate: (moduleId: NavModuleId) => void;
  onResetData: () => Promise<void>;
}

export function ModulePlaceholder({
  moduleId,
  activeProjectId,
  state,
  storageInfo,
  onSelectProject,
  onNavigate,
  onResetData,
}: ModulePlaceholderProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const navConfig = NAV_ITEMS_BY_ID[moduleId];
  const Icon = navConfig.icon;
  const isConsolidated = activeProjectId === ALL_PROJECTS_ID;
  const activeProject = state.projects.find((p) => p.projectId === activeProjectId);
  const contextLabel = activeProject
    ? `${activeProject.projectCode} · ${activeProject.projectName}`
    : 'All Projects · Consolidated View';

  const handleConfirmReset = async () => {
    await onResetData();
    setConfirmReset(false);
    setResetMessage('Prototype LocalStorage restored to initial seed data.');
    setTimeout(() => setResetMessage(null), 4000);
  };

  // Dedicated interactive FIFO Valuation preview screen
  if (moduleId === 'fifo-valuation') {
    return (
      <div className="space-y-6">
        <PageHeader
          contextLabel={contextLabel}
          title={navConfig.label}
          subtitle={navConfig.description}
          actions={
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Dashboard
            </button>
          }
        />

        <FifoPreviewPanel
          activeProjectId={activeProjectId}
          projects={state.projects}
          items={state.items}
          unitsOfMeasure={state.unitsOfMeasure}
          onSelectProject={onSelectProject}
        />
      </div>
    );
  }

  // Dedicated Settings screen for LocalStorage prototype control
  if (moduleId === 'settings') {
    return (
      <div className="space-y-6">
        <PageHeader
          contextLabel="System Configuration"
          title={navConfig.label}
          subtitle={navConfig.description}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center">
                <HardDrive className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Local Storage Persistence</h2>
                <p className="text-xs text-slate-500">
                  Client-side repository active before ASP.NET Core API integration
                </p>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600 text-xs">Storage Key</dt>
                <dd className="font-mono text-xs text-slate-900">{storageInfo.storageKey}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600 text-xs">Schema Version</dt>
                <dd className="font-mono text-xs text-slate-900">v{storageInfo.schemaVersion}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600 text-xs">Serialized Payload</dt>
                <dd className="font-mono text-xs text-slate-900 tabular-nums">
                  {(storageInfo.sizeBytes / 1024).toFixed(2)} KB
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-600 text-xs">Records Loaded</dt>
                <dd className="font-mono text-xs text-slate-900 tabular-nums">
                  {state.projects.length} projects · {state.batches.length} batches ·{' '}
                  {state.movements.length} movements
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Database className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Reset Prototype Seed Data</h2>
                  <p className="text-xs text-slate-500">
                    Restore the default construction projects, items, FIFO batches, and movements.
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 pt-1 leading-relaxed">
                This replaces the current browser LocalStorage state with clean seed records and resets the global project selector to Consolidated View.
              </p>
            </div>

            {resetMessage && (
              <div
                role="status"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
              >
                {resetMessage}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-lg border border-slate-300 bg-white hover:bg-zinc-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore Seed Data
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render crisp read-only master preview tables where seeded records already exist
  const renderSeedPreview = () => {
    switch (moduleId) {
      case 'projects':
        return (
          <DataTable<Project>
            ariaLabel="Seeded projects directory"
            data={state.projects}
            rowKey={(p) => p.projectId}
            columns={[
              {
                key: 'code',
                header: 'Code',
                render: (p) => <span className="font-mono font-medium text-slate-900">{p.projectCode}</span>,
              },
              {
                key: 'name',
                header: 'Project Name',
                render: (p) => <span className="font-medium text-slate-900">{p.projectName}</span>,
              },
              {
                key: 'location',
                header: 'Location',
                render: (p) => <span className="text-slate-600">{p.location}</span>,
              },
              {
                key: 'budget',
                header: 'Budget',
                align: 'right',
                render: (p) => (
                  <span className="font-mono tabular-nums text-slate-900">{formatCurrency(p.budget)}</span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                align: 'right',
                render: (p) => <StatusBadge variant={p.status} />,
              },
            ]}
          />
        );
      case 'items': {
        const catMap = new Map(state.categories.map((c) => [c.categoryId, c.categoryName]));
        const uomMap = new Map(state.unitsOfMeasure.map((u) => [u.uomId, u.abbreviation]));
        return (
          <DataTable<Item>
            ariaLabel="Seeded items catalog"
            data={state.items}
            rowKey={(i) => i.itemId}
            columns={[
              {
                key: 'code',
                header: 'Item Code',
                render: (i) => <span className="font-mono font-medium text-slate-900">{i.itemCode}</span>,
              },
              {
                key: 'name',
                header: 'Item Name',
                render: (i) => <span className="font-medium text-slate-900">{i.itemName}</span>,
              },
              {
                key: 'category',
                header: 'Category',
                render: (i) => <span className="text-slate-600">{catMap.get(i.categoryId) ?? '—'}</span>,
              },
              {
                key: 'uom',
                header: 'UOM',
                render: (i) => <span className="font-mono text-xs text-slate-600">{uomMap.get(i.uomId) ?? '—'}</span>,
              },
              {
                key: 'reorder',
                header: 'Reorder Level',
                align: 'right',
                render: (i) => <span className="font-mono tabular-nums text-slate-900">{i.reorderLevel}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                align: 'right',
                render: (i) => <StatusBadge variant={i.status} />,
              },
            ]}
          />
        );
      }
      case 'categories':
        return (
          <DataTable<Category>
            ariaLabel="Seeded categories"
            data={state.categories}
            rowKey={(c) => c.categoryId}
            columns={[
              {
                key: 'name',
                header: 'Category Name',
                render: (c) => <span className="font-medium text-slate-900">{c.categoryName}</span>,
              },
              {
                key: 'description',
                header: 'Description',
                render: (c) => <span className="text-slate-600">{c.description}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                align: 'right',
                render: (c) => <StatusBadge variant={c.status} />,
              },
            ]}
          />
        );
      case 'uom':
        return (
          <DataTable<UnitOfMeasure>
            ariaLabel="Seeded units of measure"
            data={state.unitsOfMeasure}
            rowKey={(u) => u.uomId}
            columns={[
              {
                key: 'name',
                header: 'Unit Name',
                render: (u) => <span className="font-medium text-slate-900">{u.uomName}</span>,
              },
              {
                key: 'abbr',
                header: 'Abbreviation',
                render: (u) => <span className="font-mono text-slate-700">{u.abbreviation}</span>,
              },
              {
                key: 'factor',
                header: 'Conversion Factor',
                align: 'right',
                render: (u) => (
                  <span className="font-mono tabular-nums text-slate-900">{u.conversionFactor}</span>
                ),
              },
            ]}
          />
        );
      case 'suppliers':
        return (
          <DataTable<Supplier>
            ariaLabel="Seeded suppliers"
            data={state.suppliers}
            rowKey={(s) => s.supplierId}
            columns={[
              {
                key: 'name',
                header: 'Supplier Name',
                render: (s) => <span className="font-medium text-slate-900">{s.supplierName}</span>,
              },
              {
                key: 'contact',
                header: 'Contact Person',
                render: (s) => <span className="text-slate-600">{s.contactPerson}</span>,
              },
              {
                key: 'phone',
                header: 'Phone',
                render: (s) => <span className="font-mono text-xs text-slate-600">{s.phone}</span>,
              },
              {
                key: 'address',
                header: 'Address',
                render: (s) => <span className="text-slate-500 text-xs">{s.address}</span>,
              },
            ]}
          />
        );
      case 'stores': {
        const projMap = new Map(state.projects.map((p) => [p.projectId, `${p.projectCode}: ${p.projectName}`]));
        const scopedStores = isConsolidated
          ? state.stores
          : state.stores.filter((s) => s.projectId === activeProjectId);
        return (
          <DataTable<Store>
            ariaLabel="Seeded stores and warehouses"
            data={scopedStores}
            rowKey={(s) => s.storeId}
            columns={[
              {
                key: 'code',
                header: 'Store Code',
                render: (s) => <span className="font-mono font-medium text-slate-900">{s.storeCode}</span>,
              },
              {
                key: 'name',
                header: 'Store Name',
                render: (s) => <span className="font-medium text-slate-900">{s.storeName}</span>,
              },
              {
                key: 'project',
                header: 'Assigned Project',
                render: (s) => <span className="text-slate-600">{projMap.get(s.projectId) ?? s.projectId}</span>,
              },
              {
                key: 'location',
                header: 'Location',
                render: (s) => <span className="text-slate-500">{s.location}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                align: 'right',
                render: (s) => <StatusBadge variant={s.status} />,
              },
            ]}
          />
        );
      }
      default:
        return null;
    }
  };

  const previewTable = renderSeedPreview();

  return (
    <div className="space-y-6">
      <PageHeader
        contextLabel={contextLabel}
        title={navConfig.label}
        subtitle={navConfig.description}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Dashboard
          </button>
        }
      />

      {navConfig.requiresSingleProject && isConsolidated && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Project selection required for {navConfig.label}
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                All Projects is a consolidated reporting view. Transactions never permit GRN creation or stock issuance without isolating a single project.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {state.projects.map((p) => (
              <button
                key={p.projectId}
                type="button"
                onClick={() => onSelectProject(p.projectId)}
                className="px-3 py-1.5 rounded-md bg-white border border-amber-300 text-xs font-medium text-amber-900 hover:bg-amber-100/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Select {p.projectCode}
              </button>
            ))}
          </div>
        </div>
      )}

      {previewTable ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Seeded {navConfig.label} (Read-Only Foundation)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Full create/edit forms will be added in the next module prompt.
              </p>
            </div>
          </div>
          {previewTable}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg px-6 py-14 flex flex-col items-center justify-center text-center">
          <div className="h-12 w-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 mb-4">
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            {navConfig.label} module ready for build
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md">
            Navigation route, active project context ({activeProject ? `${activeProject.projectCode}: ${activeProject.projectName}` : 'All Projects'}), LocalStorage repository, and decimal.js FIFO service layer are wired and ready for{' '}
            {navConfig.plannedPrompt ?? 'this module'}.
          </p>
          <div className="mt-5 flex items-center gap-2.5 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => onNavigate('fifo-valuation')}
              className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Test FIFO Preview Engine
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-zinc-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
