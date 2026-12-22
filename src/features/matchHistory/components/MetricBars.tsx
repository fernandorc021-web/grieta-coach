// Each figure of a review as a bar, with a mark where the role's usual value is.
import type { Metric } from '../../../core/review/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { metricParams } from '../reviewText.ts';

const tone = (points: number) => (points >= 75 ? 'good' : points <= 45 ? 'poor' : '');

export function MetricBars({ metrics }: { metrics: Metric[] }) {
  const t = useT();
  return (
    <div className="metrics">
      {metrics.map((m) => {
        const { value, expected } = metricParams(m);
        return (
          <div key={m.key} className={`metric ${tone(m.points)}`}>
            <span>{t(`review.metric.${m.key}`)}</span>
            <span className="metric-bar"><i style={{ width: `${m.points}%` }} /></span>
            <strong>{value}</strong>
            <span className="muted small">{t('review.expected', { n: expected })}</span>
          </div>
        );
      })}
    </div>
  );
}
