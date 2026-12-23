import Decimal from 'decimal.js';

// Configure high-precision decimal arithmetic globally for ERP calculations
Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

/**
 * Safely parses a decimal string into a Decimal instance.
 * Returns Decimal(0) if the input is invalid or empty.
 */
export function toDecimal(value: string | number | null | undefined): Decimal {
  if (value === null || value === undefined || value === '') {
    return new Decimal(0);
  }
  try {
    const parsed = new Decimal(value);
    return parsed.isFinite() ? parsed : new Decimal(0);
  } catch {
    return new Decimal(0);
  }
}

/**
 * Formats a decimal string as Pakistani/South Asian style or standard comma-grouped currency with "Rs." prefix.
 * Uses pure Decimal rounding without native floating-point arithmetic.
 */
export function formatCurrency(value: string, decimals = 2): string {
  const dec = toDecimal(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
  const isNegative = dec.isNegative();
  const absStr = dec.abs().toFixed(decimals);
  const [intPart, fracPart] = absStr.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNegative ? '-' : '';
  return fracPart !== undefined
    ? `${sign}Rs. ${formattedInt}.${fracPart}`
    : `${sign}Rs. ${formattedInt}`;
}

/**
 * Formats a compact currency readout for tight KPI or chart headers.
 */
export function formatCurrencyCompact(value: string): string {
  const dec = toDecimal(value);
  const abs = dec.abs();
  const sign = dec.isNegative() ? '-' : '';
  if (abs.gte(10_000_000)) {
    return `${sign}Rs. ${abs.div(1_000_000).toFixed(2)}M`;
  }
  if (abs.gte(1_000_000)) {
    return `${sign}Rs. ${abs.div(1_000_000).toFixed(2)}M`;
  }
  return formatCurrency(value, 2);
}

/**
 * Formats a quantity string trimming redundant trailing zeros while preserving real precision.
 */
export function formatQuantity(value: string, maxDecimals = 2): string {
  const dec = toDecimal(value).toDecimalPlaces(maxDecimals, Decimal.ROUND_HALF_UP);
  const fixed = dec.toFixed(maxDecimals);
  const [intPart, fracPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (!fracPart) return formattedInt;
  const trimmedFrac = fracPart.replace(/0+$/, '');
  return trimmedFrac.length > 0 ? `${formattedInt}.${trimmedFrac}` : formattedInt;
}

/**
 * Formats an ISO date string into a concise, scannable ERP date (e.g., "14 Dec 2026").
 */
export function formatDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats a percentage value calculated with Decimal.
 */
export function formatPercent(value: string, decimals = 1): string {
  const dec = toDecimal(value).toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP);
  return `${dec.toFixed(decimals)}%`;
}

export function isSameYearMonth(isoDate: string, referenceDate: Date = new Date()): boolean {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getUTCFullYear() === referenceDate.getUTCFullYear() &&
    parsed.getUTCMonth() === referenceDate.getUTCMonth()
  );
}
