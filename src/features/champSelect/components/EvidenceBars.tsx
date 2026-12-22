// How much backs a recommendation, as one to three bars; the title says what it rests on.
import type { Evidence } from '../../../core/engine/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';

export function EvidenceBars({ evidence }: { evidence: Evidence }) {
  const t = useT();
  const label = t(`evidence.${evidence}`);
  return (
    <span className={`evidence level-${evidence}`} role="img" aria-label={label} title={label}>
      {[1, 2, 3].map((n) => <i key={n} className={n <= evidence ? 'on' : ''} />)}
    </span>
  );
}
