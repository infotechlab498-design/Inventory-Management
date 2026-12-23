import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFifoPreview,
  calculateBatchesValuation,
  calculateBatchesQuantity,
} from './fifoCalculator';
import type { InventoryBatch } from '../types/inventory';

const sampleBatches: InventoryBatch[] = [
  {
    batchId: 'bth-002',
    projectId: 'prj-101',
    storeId: 'str-plaza',
    itemId: 'itm-cable',
    purchaseDate: '2026-09-04T10:30:00.000Z',
    grnNumber: 'GRN-002',
    supplierId: 'sup-prime',
    unitCost: '550.00',
    initialQty: '150',
    remainingQty: '150',
    createdAt: '2026-09-04T10:30:00.000Z',
  },
  {
    batchId: 'bth-001',
    projectId: 'prj-101',
    storeId: 'str-plaza',
    itemId: 'itm-cable',
    purchaseDate: '2026-08-10T09:15:00.000Z',
    grnNumber: 'GRN-001',
    supplierId: 'sup-prime',
    unitCost: '500.00',
    initialQty: '100',
    remainingQty: '100',
    createdAt: '2026-08-10T09:15:00.000Z',
  },
  // Depleted batch must be skipped
  {
    batchId: 'bth-000',
    projectId: 'prj-101',
    storeId: 'str-plaza',
    itemId: 'itm-cable',
    purchaseDate: '2026-07-01T09:00:00.000Z',
    grnNumber: 'GRN-000',
    supplierId: 'sup-prime',
    unitCost: '400.00',
    initialQty: '50',
    remainingQty: '0',
    createdAt: '2026-07-01T09:00:00.000Z',
  },
  // Different project batch must NEVER bleed into PRJ-101
  {
    batchId: 'bth-other-proj',
    projectId: 'prj-102',
    storeId: 'str-hwy',
    itemId: 'itm-cable',
    purchaseDate: '2026-06-01T09:00:00.000Z',
    grnNumber: 'GRN-999',
    supplierId: 'sup-prime',
    unitCost: '100.00',
    initialQty: '500',
    remainingQty: '500',
    createdAt: '2026-06-01T09:00:00.000Z',
  },
];

test('consumes oldest batches first and splits accurately across multiple layers', () => {
  const before = JSON.stringify(sampleBatches);
  const result = calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', '120');

  assert.equal(result.canIssue, true);
  assert.equal(result.error, null);
  assert.equal(result.requestedQty, '120');
  assert.equal(result.availableQty, '250');
  assert.equal(result.remainingQty, '130');
  assert.equal(result.consumptions.length, 2);

  assert.equal(result.consumptions[0].batchId, 'bth-001');
  assert.equal(result.consumptions[0].quantityToConsume, '100');
  assert.equal(result.consumptions[0].totalCost, '50000.00');

  assert.equal(result.consumptions[1].batchId, 'bth-002');
  assert.equal(result.consumptions[1].quantityToConsume, '20');
  assert.equal(result.consumptions[1].totalCost, '11000.00');

  assert.equal(result.totalCost, '61000.00');
  assert.equal(result.averageUnitCost, '508.33');

  // Verify strict immutability
  assert.equal(JSON.stringify(sampleBatches), before);
});

test('uses createdAt and batchId ASC as deterministic tie-breakers on same purchaseDate', () => {
  const tiedBatches: InventoryBatch[] = [
    {
      batchId: 'bth-b',
      projectId: 'prj-101',
      storeId: 'str-1',
      itemId: 'itm-1',
      purchaseDate: '2026-10-01T00:00:00.000Z',
      grnNumber: 'GRN-B',
      supplierId: 'sup-1',
      unitCost: '20.00',
      initialQty: '10',
      remainingQty: '10',
      createdAt: '2026-10-01T08:00:00.000Z',
    },
    {
      batchId: 'bth-a',
      projectId: 'prj-101',
      storeId: 'str-1',
      itemId: 'itm-1',
      purchaseDate: '2026-10-01T00:00:00.000Z',
      grnNumber: 'GRN-A',
      supplierId: 'sup-1',
      unitCost: '15.00',
      initialQty: '10',
      remainingQty: '10',
      createdAt: '2026-10-01T08:00:00.000Z',
    },
    {
      batchId: 'bth-earlier',
      projectId: 'prj-101',
      storeId: 'str-1',
      itemId: 'itm-1',
      purchaseDate: '2026-10-01T00:00:00.000Z',
      grnNumber: 'GRN-E',
      supplierId: 'sup-1',
      unitCost: '10.00',
      initialQty: '5',
      remainingQty: '5',
      createdAt: '2026-10-01T07:30:00.000Z',
    },
  ];

  const result = calculateFifoPreview(tiedBatches, 'prj-101', 'itm-1', '12');
  assert.equal(result.canIssue, true);
  assert.deepEqual(
    result.consumptions.map((c) => c.batchId),
    ['bth-earlier', 'bth-a']
  );
  // 5 * 10 + 7 * 15 = 50 + 105 = 155
  assert.equal(result.totalCost, '155.00');
});

test('rejects over-issuance and prevents negative inventory', () => {
  const result = calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', '300');
  assert.equal(result.canIssue, false);
  assert.equal(result.consumptions.length, 0);
  assert.equal(result.availableQty, '250');
  assert.equal(result.remainingQty, '250');
  assert.match(result.error ?? '', /Insufficient stock/i);
});

test('rejects consolidated ALL project scope', () => {
  const result = calculateFifoPreview(sampleBatches, 'ALL', 'itm-cable', '10');
  assert.equal(result.canIssue, false);
  assert.match(result.error ?? '', /specific project/i);
});

test('rejects zero, negative, and non-numeric quantities', () => {
  assert.equal(calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', '0').canIssue, false);
  assert.equal(calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', '-5').canIssue, false);
  assert.equal(calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', 'abc').canIssue, false);
  assert.equal(calculateFifoPreview(sampleBatches, 'prj-101', 'itm-cable', '').canIssue, false);
});

test('maintains exact decimal.js precision without floating-point drift', () => {
  const decimalBatches: InventoryBatch[] = [
    {
      batchId: 'bth-dec-1',
      projectId: 'prj-x',
      storeId: null,
      itemId: 'itm-dec',
      purchaseDate: '2026-01-01T00:00:00.000Z',
      grnNumber: 'GRN-D1',
      supplierId: 'sup-1',
      unitCost: '0.1',
      initialQty: '1',
      remainingQty: '1',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      batchId: 'bth-dec-2',
      projectId: 'prj-x',
      storeId: null,
      itemId: 'itm-dec',
      purchaseDate: '2026-01-02T00:00:00.000Z',
      grnNumber: 'GRN-D2',
      supplierId: 'sup-1',
      unitCost: '0.2',
      initialQty: '1',
      remainingQty: '1',
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ];
  // 1 * 0.1 + 1 * 0.2 must be exactly 0.30, never 0.30000000000000004
  assert.equal(calculateBatchesValuation(decimalBatches), '0.30');
  assert.equal(calculateBatchesQuantity(decimalBatches), '2');
});
