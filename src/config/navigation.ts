import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Boxes,
  Building2,
  Calculator,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Package,
  RotateCcw,
  Ruler,
  ScrollText,
  Settings,
  Tags,
  Truck,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { NavModuleId, NavSectionId } from '../types/inventory';

export interface NavItemConfig {
  id: NavModuleId;
  label: string;
  section: NavSectionId;
  icon: LucideIcon;
  description: string;
  requiresSingleProject?: boolean;
  plannedPrompt?: string;
}

export interface NavSectionConfig {
  id: NavSectionId;
  label: string;
}

export const NAV_SECTIONS: NavSectionConfig[] = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'inventory', label: 'INVENTORY' },
  { id: 'master-data', label: 'MASTER DATA' },
  { id: 'reports', label: 'REPORTS' },
  { id: 'system', label: 'SYSTEM' },
];

export const NAV_ITEMS: NavItemConfig[] = [
  // OVERVIEW
  {
    id: 'dashboard',
    label: 'Dashboard',
    section: 'overview',
    icon: LayoutDashboard,
    description: 'Consolidated or project-scoped KPIs, stock health, and recent ledger activity.',
  },

  // INVENTORY
  {
    id: 'inventory-overview',
    label: 'Inventory Overview',
    section: 'inventory',
    icon: Boxes,
    description: 'Project-isolated stock balances, batch counts, and reorder thresholds.',
    plannedPrompt: 'Stock Matrix & Batch Drilldown',
  },
  {
    id: 'grn',
    label: 'Goods Received (GRN)',
    section: 'inventory',
    icon: ArrowDownToLine,
    description: 'Record incoming supplier deliveries and create timestamped FIFO cost layers.',
    requiresSingleProject: true,
    plannedPrompt: 'GRN Receiving Workflow',
  },
  {
    id: 'gin',
    label: 'Goods Issued (GIN)',
    section: 'inventory',
    icon: ArrowUpFromLine,
    description: 'Issue materials to site teams with automated oldest-layer FIFO consumption.',
    requiresSingleProject: true,
    plannedPrompt: 'GIN Issuance & Live FIFO Preview',
  },
  {
    id: 'stock-transfers',
    label: 'Stock Transfers',
    section: 'inventory',
    icon: ArrowLeftRight,
    description: 'Transfer tracked cost layers between stores and active construction sites.',
    requiresSingleProject: true,
    plannedPrompt: 'Inter-Store Transfer Workflow',
  },
  {
    id: 'material-returns',
    label: 'Material Returns',
    section: 'inventory',
    icon: RotateCcw,
    description: 'Process unused site material returns back into their original project store.',
    requiresSingleProject: true,
    plannedPrompt: 'Material Return Workflow',
  },

  // MASTER DATA
  {
    id: 'projects',
    label: 'Projects',
    section: 'master-data',
    icon: FolderKanban,
    description: 'Manage construction sites, budgets, locations, and operational statuses.',
    plannedPrompt: 'Project Master Registry',
  },
  {
    id: 'items',
    label: 'Items / Products',
    section: 'master-data',
    icon: Package,
    description: 'Centralized material catalog with item codes, UOM mappings, and reorder levels.',
    plannedPrompt: 'Item Catalog Management',
  },
  {
    id: 'categories',
    label: 'Categories',
    section: 'master-data',
    icon: Tags,
    description: 'Classify materials across electrical, plumbing, civil, and hardware groups.',
    plannedPrompt: 'Category Management',
  },
  {
    id: 'uom',
    label: 'Units of Measure',
    section: 'master-data',
    icon: Ruler,
    description: 'Define base units and conversion factors for accurate quantity tracking.',
    plannedPrompt: 'UOM Conversion Setup',
  },
  {
    id: 'suppliers',
    label: 'Suppliers',
    section: 'master-data',
    icon: Truck,
    description: 'Vendor directory linked to goods received notes and purchase history.',
    plannedPrompt: 'Supplier Directory',
  },
  {
    id: 'stores',
    label: 'Stores / Warehouses',
    section: 'master-data',
    icon: Warehouse,
    description: 'Site warehouses and storage bays isolated under their parent project.',
    plannedPrompt: 'Store & Warehouse Registry',
  },

  // REPORTS
  {
    id: 'fifo-valuation',
    label: 'FIFO Valuation',
    section: 'reports',
    icon: Layers,
    description: 'Inspect active cost layers and run non-mutating FIFO issuance previews.',
  },
  {
    id: 'stock-ledger',
    label: 'Stock Movement Ledger',
    section: 'reports',
    icon: ScrollText,
    description: 'Chronological audit trail of GRN, GIN, return, and transfer movements.',
    plannedPrompt: 'Full Movement Ledger & Export',
  },
  {
    id: 'project-costing',
    label: 'Project Costing',
    section: 'reports',
    icon: Calculator,
    description: 'Compare consumed FIFO material cost against allocated project budgets.',
    plannedPrompt: 'Budget vs. Actual Costing Report',
  },

  // SYSTEM
  {
    id: 'settings',
    label: 'Settings',
    section: 'system',
    icon: Settings,
    description: 'Manage local prototype storage, seed data reset, and ERP display defaults.',
  },
];

export const NAV_ITEMS_BY_ID: Record<NavModuleId, NavItemConfig> = NAV_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<NavModuleId, NavItemConfig>
);

export const BRAND_ICON = Building2;
