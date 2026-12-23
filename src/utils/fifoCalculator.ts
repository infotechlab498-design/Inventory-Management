import Decimal from 'decimal.js';
import type {
  FifoConsumption,
  FifoPreviewResult,
  InventoryBatch,
} from '../types/inventory';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

const ZERO_MONEY = '0.00';
const ZERO_QTY = '0';

/**
 * Deterministic comparator for FIFO batch ordering:
 * 1. purchaseDate ASC
 * 2. createdAt ASC
 * 3. batchId ASC
 */
export function compareFifoBatches(a: InventoryBatch, b: InventoryBatch): number {
  const purchaseA = Date.parse(a.purchaseDate);
  const purchaseB = Date.parse(b.purchaseDate);

  if (!Number.isNaN(purchaseA) && !Number.isNaN(purchaseB) && purchaseA !== purchaseB) {
    return purchaseA - purchaseB;
  }
  if (a.purchaseDate !== b.purchaseDate) {
    return a.purchaseDate.localeCompare(b.purchaseDate);
  }

  const createdA = Date.parse(a.createdAt);
  const createdB = Date.parse(b.createdAt);
  if (!Number.isNaN(createdA) && !Number.isNaN(createdB) && createdA !== createdB) {
    return createdA - createdB;
  }
  if (a.createdAt !== b.createdAt) {
    return a.createdAt.localeCompare(b.createdAt);
  }

  return a.batchId.localeCompare(b.batchId);
}

/**
 * Normalizes a quantity Decimal into a clean string without unnecessary trailing zeros.
 */
function formatDecimalQty(value: Decimal): string {
  const fixed = value.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toFixed(4);
  return fixed.replace(/\.?0+$/, '') || ZERO_QTY;
}

/**
 * Filters, validates, and sorts eligible FIFO batches for a single project and item.
 * Never mutates the input array or batch objects.
 */
export function getEligibleFifoBatches(
  batches: readonly InventoryBatch[],
  projectId: string,
  itemId: string
): InventoryBatch[] {
  return batches
    .filter((batch) => {
      if (batch.projectId !== projectId || batch.itemId !== itemId) {
        return false;
      }
      try {
        return new Decimal(batch.remainingQty).gt(0);
      } catch {
        return false;
      }
    })
    .slice()
    .sort(compareFifoBatches);
}

/**
 * Pure, non-mutating FIFO consumption preview engine.
 *
 * Strictly enforces:
 * - Project isolation (single projectId required; rejects consolidated 'ALL' scope)
 * - Item isolation
 * - Only batches with remainingQty > 0
 * - Ordered by purchaseDate ASC, createdAt ASC, batchId ASC
 * - Never allows negative inventory
 * - Uses decimal.js exclusively for all arithmetic
 */
export function calculateFifoPreview(
  batches: readonly InventoryBatch[],
  projectId: string,
  itemId: string,
  issueQty: string
): FifoPreviewResult {
  if (!projectId || projectId === 'ALL') {
    return {
      requestedQty: issueQty || ZERO_QTY,
      availableQty: ZERO_QTY,
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: ZERO_QTY,
      consumptions: [],
      error: 'Select a specific project before calculating FIFO stock issuance.',
    };
  }

  if (!itemId) {
    return {
      requestedQty: issueQty || ZERO_QTY,
      availableQty: ZERO_QTY,
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: ZERO_QTY,
      consumptions: [],
      error: 'Select an item to preview FIFO consumption.',
    };
  }

  const eligibleBatches = getEligibleFifoBatches(batches, projectId, itemId);
  const availableDecimal = eligibleBatches.reduce(
    (sum, batch) => sum.plus(new Decimal(batch.remainingQty)),
    new Decimal(0)
  );

  let requestedDecimal: Decimal;
  try {
    const trimmed = issueQty.trim();
    if (trimmed === '') {
      return {
        requestedQty: ZERO_QTY,
        availableQty: formatDecimalQty(availableDecimal),
        canIssue: false,
        totalCost: ZERO_MONEY,
        averageUnitCost: ZERO_MONEY,
        remainingQty: formatDecimalQty(availableDecimal),
        consumptions: [],
        error: 'Enter an issue quantity greater than zero.',
      };
    }
    requestedDecimal = new Decimal(trimmed);
  } catch {
    return {
      requestedQty: issueQty,
      availableQty: formatDecimalQty(availableDecimal),
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: formatDecimalQty(availableDecimal),
      consumptions: [],
      error: 'Issue quantity must be a valid decimal number.',
    };
  }

  if (!requestedDecimal.isFinite() || requestedDecimal.lte(0)) {
    return {
      requestedQty: requestedDecimal.isFinite() ? formatDecimalQty(requestedDecimal) : issueQty,
      availableQty: formatDecimalQty(availableDecimal),
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: formatDecimalQty(availableDecimal),
      consumptions: [],
      error: 'Issue quantity must be greater than zero.',
    };
  }

  if (availableDecimal.lte(0)) {
    return {
      requestedQty: formatDecimalQty(requestedDecimal),
      availableQty: ZERO_QTY,
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: ZERO_QTY,
      consumptions: [],
      error: 'No available stock remains in this project for the selected item.',
    };
  }

  if (requestedDecimal.gt(availableDecimal)) {
    const shortage = requestedDecimal.minus(availableDecimal);
    return {
      requestedQty: formatDecimalQty(requestedDecimal),
      availableQty: formatDecimalQty(availableDecimal),
      canIssue: false,
      totalCost: ZERO_MONEY,
      averageUnitCost: ZERO_MONEY,
      remainingQty: formatDecimalQty(availableDecimal),
      consumptions: [],
      error: `Insufficient stock. Requested ${formatDecimalQty(requestedDecimal)}, available ${formatDecimalQty(availableDecimal)} (short by ${formatDecimalQty(shortage)}).`,
    };
  }

  let qtyLeftToConsume = requestedDecimal;
  let totalCostDecimal = new Decimal(0);
  const consumptions: FifoConsumption[] = [];

  for (const batch of eligibleBatches) {
    if (qtyLeftToConsume.lte(0)) {
      break;
    }

    const batchRemaining = new Decimal(batch.remainingQty);
    const consumeQty = Decimal.min(batchRemaining, qtyLeftToConsume);
    const unitCost = new Decimal(batch.unitCost);
    const lineCost = consumeQty.times(unitCost);

    consumptions.push({
      batchId: batch.batchId,
      grnNumber: batch.grnNumber,
      purchaseDate: batch.purchaseDate,
      quantityToConsume: formatDecimalQty(consumeQty),
      unitCost: unitCost.toFixed(2),
      totalCost: lineCost.toFixed(2),
    });

    totalCostDecimal = totalCostDecimal.plus(lineCost);
    qtyLeftToConsume = qtyLeftToConsume.minus(consumeQty);
  }

  const averageUnitCostDecimal = totalCostDecimal.div(requestedDecimal);
  const remainingAfterIssue = availableDecimal.minus(requestedDecimal);

  return {
    requestedQty: formatDecimalQty(requestedDecimal),
    availableQty: formatDecimalQty(availableDecimal),
    canIssue: true,
    totalCost: totalCostDecimal.toFixed(2),
    averageUnitCost: averageUnitCostDecimal.toFixed(2),
    remainingQty: formatDecimalQty(remainingAfterIssue),
    consumptions,
    error: null,
  };
}

/**
 * Calculates the exact FIFO valuation of a set of batches using decimal.js.
 */
export function calculateBatchesValuation(batches: readonly InventoryBatch[]): string {
  const total = batches.reduce((sum, batch) => {
    try {
      const remaining = new Decimal(batch.remainingQty);
      if (remaining.lte(0)) return sum;
      return sum.plus(remaining.times(new Decimal(batch.unitCost)));
    } catch {
      return sum;
    }
  }, new Decimal(0));
  return total.toFixed(2);
}

/**
 * Sums remaining quantity across batches using decimal.js.
 */
export function calculateBatchesQuantity(batches: readonly InventoryBatch[]): string {
  const total = batches.reduce((sum, batch) => {
    try {
      const remaining = new Decimal(batch.remainingQty);
      if (remaining.lte(0)) return sum;
      return sum.plus(remaining);
    } catch {
      return sum;
    }
  }, new Decimal(0));
  return formatDecimalQty(total);
}
