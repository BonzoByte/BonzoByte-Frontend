import { environment } from '@env/environment';

/** Local presentation switch only. Keep the existing market calculations intact. */
export const PROBABILITY_FIRST = 'probabilityFirst' in environment && environment.probabilityFirst === true;

export type ModelOddsFormat = 'decimal' | 'fractional' | 'american';

/** Render the original fair price; never feed the rounded display back into the model. */
export function formatModelOdds(price: number | null | undefined, format: ModelOddsFormat,
  number: (value: number, digits: number) => string): string {
  if (price == null || !Number.isFinite(price) || price <= 1) return '—';
  if (format === 'decimal') return number(price, 2);
  const profit = price - 1;
  if (format === 'american') {
    const magnitude = profit >= 1 ? 100 * profit : 100 / profit;
    return Number.isFinite(magnitude) ? (profit >= 1 ? '+' : '−') + number(Math.round(magnitude), 0) : '—';
  }
  // Nearest readable fraction, also considering 1/n for heavy favourites.
  let den = Math.max(1, Math.round(1 / profit)), num = 1, error = Math.abs(profit - num / den);
  for (let d = 1; d <= 20; d++) {
    const n = Math.max(1, Math.round(profit * d));
    const diff = Math.abs(profit - n / d);
    if (diff < error || (diff === error && d < den)) { den = d; num = n; error = diff; }
  }
  return number(num, 0) + '/' + number(den, 0);
}

/** Explicit units avoid interpreting a 0.9% forecast as a 90% forecast. */
export function modelDecimalOdds(value: unknown, unit: 'fraction' | 'percent'): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const probability = unit === 'percent' ? value / 100 : value;
  if (probability <= 0 || probability >= 1) return null;
  const odds = 1 / probability;
  return Number.isFinite(odds) ? odds : null;
}
