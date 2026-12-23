import Decimal from 'decimal.js';
import {
  ALL_PROJECTS_ID,
  type ActiveProjectScope,
  type Category,
  type DashboardSummary,
  type EnrichedStockMovement,
  type FifoPreviewResult,
  type InventoryBatch,
  type InventoryItemSummary,
  type InventoryState,
  type Item,
  type LowStockAlert,
  type Project,
  type ProjectInventorySummary,
  type StockMovement,
  type Store,
  type Supplier,
  type UnitOfMeasure,
} from '../types/inventory';
import {
  calculateBatchesQuantity,
  calculateBatchesValuation,
  calculateFifoPreview as runFifoEngine,
  getEligibleFifoBatches,
} from '../utils/fifoCalculator';
import { isSameYearMonth, toDecimal } from '../utils/formatters';
import {
  getStorageMetadata,
  loadInventoryState,
  persistActiveProject,
  resetInventoryStorage,
} from './storageService';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

/**
 * Centralized inventory service layer.
 * Every method is async-ready so mock LocalStorage calls can later be swapped
 * cleanly with Axios + ASP.NET Core Web API endpoints without rewriting UI code.
 */
export interface IInventoryService {
  getInitialState(): Promise<InventoryState>;
  getProjects(): Promise<Project[]>;
  getCategories(): Promise<Category[]>;
  getUnitsOfMeasure(): Promise<UnitOfMeasure[]>;
  getItems(): Promise<Item[]>;
  getSuppliers(): Promise<Supplier[]>;
  getStores(): Promise<Store[]>;
  getBatches(projectId?: ActiveProjectScope): Promise<InventoryBatch[]>;
  getMovements(projectId?: ActiveProjectScope): Promise<EnrichedStockMovement[]>;
  getInventoryByProject(projectId: ActiveProjectScope): Promise<InventoryItemSummary[]>;
  getProjectSummaries(): Promise<ProjectInventorySummary[]>;
  getDashboardSummary(projectId: ActiveProjectScope): Promise<DashboardSummary>;
  getLowStockAlerts(projectId: ActiveProjectScope): Promise<LowStockAlert[]>;
  calculateFifoPreview(
    projectId: string,
    itemId: string,
    issueQty: string
  ): Promise<FifoPreviewResult>;
  getEligibleBatches(projectId: string, itemId: string): Promise<InventoryBatch[]>;
  setActiveProjectId(projectId: ActiveProjectScope): Promise<ActiveProjectScope>;
  resetToSeedData(): Promise<InventoryState>;
  getStorageInfo(): { storageKey: string; schemaVersion: number; sizeBytes: number };
}

function getState(): InventoryState {
  return loadInventoryState();
}

function filterByProject<T extends { projectId: string }>(
  records: readonly T[],
  projectId: ActiveProjectScope
): T[] {
  if (!projectId || projectId === ALL_PROJECTS_ID) {
    return records.slice();
  }
  return records.filter((record) => record.projectId === projectId);
}

function buildItemSummariesForScope(
  state: InventoryState,
  projectId: ActiveProjectScope
): InventoryItemSummary[] {
  const categoryMap = new Map(state.categories.map((c) => [c.categoryId, c.categoryName]));
  const uomMap = new Map(state.unitsOfMeasure.map((u) => [u.uomId, u.abbreviation]));
  const scopedBatches = filterByProject(state.batches, projectId);

  const itemsInScope =
    projectId === ALL_PROJECTS_ID
      ? state.items
      : state.items.filter((item) => scopedBatches.some((b) => b.itemId === item.itemId));

  return itemsInScope.map((item) => {
    const itemBatches = scopedBatches.filter(
      (batch) => batch.itemId === item.itemId && toDecimal(batch.remainingQty).gt(0)
    );
    const availableQty = calculateBatchesQuantity(itemBatches);
    const fifoValue = calculateBatchesValuation(itemBatches);
    const availableDec = toDecimal(availableQty);
    const reorderDec = toDecimal(item.reorderLevel);

    const avgCost = availableDec.gt(0)
      ? toDecimal(fifoValue).div(availableDec).toFixed(2)
      : '0.00';

    return {
      itemId: item.itemId,
      itemCode: item.itemCode,
      itemName: item.itemName,
      categoryName: categoryMap.get(item.categoryId) ?? 'Uncategorized',
      uomAbbreviation: uomMap.get(item.uomId) ?? 'unit',
      reorderLevel: item.reorderLevel,
      availableQty,
      fifoValue,
      averageUnitCost: avgCost,
      activeBatchCount: itemBatches.length,
      isLowStock: availableDec.gt(0) && availableDec.lt(reorderDec),
      isOutOfStock: availableDec.lte(0),
    };
  });
}

function buildLowStockAlerts(
  state: InventoryState,
  projectId: ActiveProjectScope
): LowStockAlert[] {
  const uomMap = new Map(state.unitsOfMeasure.map((u) => [u.uomId, u.abbreviation]));
  const targetProjects =
    projectId === ALL_PROJECTS_ID
      ? state.projects
      : state.projects.filter((p) => p.projectId === projectId);

  const alerts: LowStockAlert[] = [];

  for (const project of targetProjects) {
    const projectBatches = state.batches.filter(
      (b) => b.projectId === project.projectId && toDecimal(b.remainingQty).gt(0)
    );
    const trackedItemIds = new Set(projectBatches.map((b) => b.itemId));

    for (const item of state.items) {
      if (!trackedItemIds.has(item.itemId)) continue;
      const itemBatches = projectBatches.filter((b) => b.itemId === item.itemId);
      const availableQty = calculateBatchesQuantity(itemBatches);
      const availableDec = toDecimal(availableQty);
      const reorderDec = toDecimal(item.reorderLevel);

      if (availableDec.lt(reorderDec)) {
        const shortage = reorderDec.minus(availableDec);
        alerts.push({
          id: `${project.projectId}-${item.itemId}`,
          projectId: project.projectId,
          projectCode: project.projectCode,
          projectName: project.projectName,
          itemId: item.itemId,
          itemCode: item.itemCode,
          itemName: item.itemName,
          availableQty,
          reorderLevel: item.reorderLevel,
          shortageQty: shortage.toDecimalPlaces(2).toString(),
          uomAbbreviation: uomMap.get(item.uomId) ?? 'unit',
        });
      }
    }
  }

  return alerts;
}

function enrichMovements(
  state: InventoryState,
  movements: readonly StockMovement[]
): EnrichedStockMovement[] {
  const projectMap = new Map(state.projects.map((p) => [p.projectId, p]));
  const itemMap = new Map(state.items.map((i) => [i.itemId, i]));
  const uomMap = new Map(state.unitsOfMeasure.map((u) => [u.uomId, u.abbreviation]));
  const storeMap = new Map(state.stores.map((s) => [s.storeId, s.storeName]));

  return movements
    .slice()
    .sort((a, b) => Date.parse(b.movementDate) - Date.parse(a.movementDate))
    .map((m) => {
      const project = projectMap.get(m.projectId);
      const item = itemMap.get(m.itemId);
      const uomAbbr = item ? uomMap.get(item.uomId) ?? 'unit' : 'unit';
      return {
        ...m,
        projectCode: project?.projectCode ?? m.projectId,
        projectName: project?.projectName ?? 'Unknown Project',
        itemCode: item?.itemCode ?? m.itemId,
        itemName: item?.itemName ?? 'Unknown Item',
        uomAbbreviation: uomAbbr,
        storeName: m.storeId ? storeMap.get(m.storeId) ?? 'Main Store' : 'Unassigned',
      };
    });
}

export const inventoryService: IInventoryService = {
  async getInitialState(): Promise<InventoryState> {
    return getState();
  },

  async getProjects(): Promise<Project[]> {
    return getState().projects;
  },

  async getCategories(): Promise<Category[]> {
    return getState().categories;
  },

  async getUnitsOfMeasure(): Promise<UnitOfMeasure[]> {
    return getState().unitsOfMeasure;
  },

  async getItems(): Promise<Item[]> {
    return getState().items;
  },

  async getSuppliers(): Promise<Supplier[]> {
    return getState().suppliers;
  },

  async getStores(): Promise<Store[]> {
    return getState().stores;
  },

  async getBatches(projectId: ActiveProjectScope = ALL_PROJECTS_ID): Promise<InventoryBatch[]> {
    return filterByProject(getState().batches, projectId);
  },

  async getMovements(
    projectId: ActiveProjectScope = ALL_PROJECTS_ID
  ): Promise<EnrichedStockMovement[]> {
    const state = getState();
    return enrichMovements(state, filterByProject(state.movements, projectId));
  },

  async getInventoryByProject(projectId: ActiveProjectScope): Promise<InventoryItemSummary[]> {
    return buildItemSummariesForScope(getState(), projectId);
  },

  async getProjectSummaries(): Promise<ProjectInventorySummary[]> {
    const state = getState();
    return state.projects.map((project) => {
      const batches = state.batches.filter(
        (b) => b.projectId === project.projectId && toDecimal(b.remainingQty).gt(0)
      );
      const inventoryValue = calculateBatchesValuation(batches);
      const budgetDec = toDecimal(project.budget);
      const utilPct = budgetDec.gt(0)
        ? toDecimal(inventoryValue).div(budgetDec).times(100).toFixed(2)
        : '0.00';
      const storeCount = state.stores.filter((s) => s.projectId === project.projectId).length;
      const itemIds = new Set(batches.map((b) => b.itemId));
      const alerts = buildLowStockAlerts(state, project.projectId);

      return {
        projectId: project.projectId,
        projectCode: project.projectCode,
        projectName: project.projectName,
        location: project.location,
        status: project.status,
        budget: project.budget,
        storeCount,
        totalItemsTracked: itemIds.size,
        activeBatchCount: batches.length,
        inventoryValue,
        budgetUtilizationPct: utilPct,
        lowStockCount: alerts.length,
      };
    });
  },

  async getDashboardSummary(projectId: ActiveProjectScope): Promise<DashboardSummary> {
    const state = getState();
    const scopedBatches = filterByProject(state.batches, projectId).filter((b) =>
      toDecimal(b.remainingQty).gt(0)
    );
    const scopedMovements = filterByProject(state.movements, projectId);

    const totalInventoryValue = calculateBatchesValuation(scopedBatches);
    const totalStockUnits = calculateBatchesQuantity(scopedBatches);

    const activeProjectsCount =
      projectId === ALL_PROJECTS_ID
        ? state.projects.filter((p) => p.status === 'Active').length
        : state.projects.filter((p) => p.projectId === projectId && p.status === 'Active').length;

    const totalProjectsCount =
      projectId === ALL_PROJECTS_ID ? state.projects.length : 1;

    const alerts = buildLowStockAlerts(state, projectId);

    const now = new Date();
    const monthlyIssuedMovements = scopedMovements.filter(
      (m) => m.movementType === 'GIN' && isSameYearMonth(m.movementDate, now)
    );

    const monthlyQtyDec = monthlyIssuedMovements.reduce(
      (sum, m) => sum.plus(toDecimal(m.quantity)),
      new Decimal(0)
    );
    const monthlyValDec = monthlyIssuedMovements.reduce(
      (sum, m) => sum.plus(toDecimal(m.totalValue)),
      new Decimal(0)
    );

    return {
      projectScope: projectId,
      totalInventoryValue,
      activeProjectsCount,
      totalProjectsCount,
      lowStockItemsCount: alerts.length,
      monthlyMaterialIssuedQty: monthlyQtyDec.toDecimalPlaces(2).toString(),
      monthlyMaterialIssuedValue: monthlyValDec.toFixed(2),
      totalActiveBatches: scopedBatches.length,
      totalStockUnits,
    };
  },

  async getLowStockAlerts(projectId: ActiveProjectScope): Promise<LowStockAlert[]> {
    return buildLowStockAlerts(getState(), projectId);
  },

  async calculateFifoPreview(
    projectId: string,
    itemId: string,
    issueQty: string
  ): Promise<FifoPreviewResult> {
    const state = getState();
    return runFifoEngine(state.batches, projectId, itemId, issueQty);
  },

  async getEligibleBatches(projectId: string, itemId: string): Promise<InventoryBatch[]> {
    const state = getState();
    return getEligibleFifoBatches(state.batches, projectId, itemId);
  },

  async setActiveProjectId(projectId: ActiveProjectScope): Promise<ActiveProjectScope> {
    const state = persistActiveProject(projectId);
    return state.activeProjectId;
  },

  async resetToSeedData(): Promise<InventoryState> {
    return resetInventoryStorage();
  },

  getStorageInfo() {
    return getStorageMetadata();
  },
};
