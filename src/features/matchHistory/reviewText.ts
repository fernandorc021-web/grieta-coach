// The figures of a review as text: shares in percent, big numbers shortened.
import type { Metric } from '../../core/review/types.ts';
import { fmtGold, pct } from '../../shared/lib/format.ts';

export function metricText(metric: Metric, value: number): string {
  if (metric.key === 'participation') return pct(value);
  if (['damage', 'taken', 'gold'].includes(metric.key)) return fmtGold(value);
  return String(Math.round(value));
}

export const metricParams = (m: Metric) => ({ value: metricText(m, m.value), expected: metricText(m, m.expected) });
