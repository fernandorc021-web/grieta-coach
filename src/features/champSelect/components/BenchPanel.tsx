// The player's champion next to the ones they could swap to. It compares; the swap itself is
// always made by the player in the client.
import type { BenchPick } from '../../../core/engine/aram/rankBench.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { BenchCard } from './BenchCard.tsx';

export function BenchPanel({ bench, choosing, mayhem }: { bench: BenchPick[]; choosing: boolean; mayhem: boolean }) {
  const t = useT();
  const alone = bench.length === 1 && bench[0].current;
  return (
    <section className="panel gold">
      <div className="panel-title"><h2>{t(choosing ? 'aram.cards' : 'aram.bench')}</h2><span className="muted small">{t('aram.benchHint')}</span></div>
      {bench.length ? <div className="option-grid">{bench.map((p) => <BenchCard key={p.id} pick={p} mayhem={mayhem} />)}</div> : <p className="muted">{t('aram.waiting')}</p>}
      {alone ? <p className="muted small">{t('aram.benchEmpty')}</p> : null}
    </section>
  );
}
