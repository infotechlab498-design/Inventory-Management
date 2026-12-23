export type EntityStatus = 'Active' | 'Inactive';

export type MovementType =
  | 'GRN'
  | 'GIN'
  | 'RETURN'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'ADJUSTMENT';

export const ALL_PROJECTS_ID = 'ALL' as const;
export type ActiveProjectScope = string; // 'ALL' or a specific projectId

export interface Project {
  projectId: string;
  projectCode: string;
  projectName: string;
  location: string;
  status: EntityStatus;
  budget: string;
}

export interface Category {
  categoryId: string;
  categoryName: string;
  description: string;
  status: EntityStatus;
}

export interface UnitOfMeasure {
  uomId: string;
  uomName: string;
  abbreviation: string;
  conversionFactor: string;
  baseUomId: string | null;
}

export interface Item {
  itemId: string;
  itemCode: string;
  itemName: string;
  categoryId: string;
  uomId: string;
  reorderLevel: string;
  status: EntityStatus;
}

export interface Supplier {
  supplierId: string;
  supplierName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
}

export interface Store {
  storeId: string;
  storeCode: string;
  storeName: string;
  projectId: string;
  location: string;
  status: EntityStatus;
}

export interface InventoryBatch {
  batchId: string;
  projectId: string;
  storeId: string | null;
  itemId: string;
  purchaseDate: string;
  grnNumber: string;
  supplierId: string;
  unitCost: string;
  initialQty: string;
  remainingQty: string;
  createdAt: string;
}

export interface StockMovement {
  movementId: string;
  projectId: string;
  storeId: string | null;
  itemId: string;
  batchId: string;
  movementType: MovementType;
  referenceNumber: string;
  quantity: string;
  unitCost: string;
  totalValue: string;
  movementDate: string;
  remarks: string;
}

export interface FifoConsumption {
  batchId: string;
  grnNumber: string;
  purchaseDate: string;
  quantityToConsume: string;
  unitCost: string;
  totalCost: string;
}

export interface FifoPreviewResult {
  requestedQty: string;
  availableQty: string;
  canIssue: boolean;
  totalCost: string;
  averageUnitCost: string;
  remainingQty: string;
  consumptions: FifoConsumption[];
  error: string | null;
}

export interface InventoryState {
  version: number;
  activeProjectId: ActiveProjectScope;
  projects: Project[];
  categories: Category[];
  unitsOfMeasure: UnitOfMeasure[];
  items: Item[];
  suppliers: Supplier[];
  stores: Store[];
  batches: InventoryBatch[];
  movements: StockMovement[];
  lastUpdatedAt: string;
}

export interface DashboardSummary {
  projectScope: ActiveProjectScope;
  totalInventoryValue: string;
  activeProjectsCount: number;
  totalProjectsCount: number;
  lowStockItemsCount: number;
  monthlyMaterialIssuedQty: string;
  monthlyMaterialIssuedValue: string;
  totalActiveBatches: number;
  totalStockUnits: string;
}

export interface InventoryItemSummary {
  itemId: string;
  itemCode: string;
  itemName: string;
  categoryName: string;
  uomAbbreviation: string;
  reorderLevel: string;
  availableQty: string;
  fifoValue: string;
  averageUnitCost: string;
  activeBatchCount: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export interface ProjectInventorySummary {
  projectId: string;
  projectCode: string;
  projectName: string;
  location: string;
  status: EntityStatus;
  budget: string;
  storeCount: number;
  totalItemsTracked: number;
  activeBatchCount: number;
  inventoryValue: string;
  budgetUtilizationPct: string;
  lowStockCount: number;
}

export interface LowStockAlert {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  itemId: string;
  itemCode: string;
  itemName: string;
  availableQty: string;
  reorderLevel: string;
  shortageQty: string;
  uomAbbreviation: string;
}

export interface EnrichedStockMovement extends StockMovement {
  projectCode: string;
  projectName: string;
  itemCode: string;
  itemName: string;
  uomAbbreviation: string;
  storeName: string;
}

export type NavSectionId = 'overview' | 'inventory' | 'master-data' | 'reports' | 'system';

export type NavModuleId =
  | 'dashboard'
  | 'inventory-overview'
  | 'grn'
  | 'gin'
  | 'stock-transfers'
  | 'material-returns'
  | 'projects'
  | 'items'
  | 'categories'
  | 'uom'
  | 'suppliers'
  | 'stores'
  | 'fifo-valuation'
  | 'stock-ledger'
  | 'project-costing'
  | 'settings';
