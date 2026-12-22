// The recommended bans, while the player still has one to make.
import type { BanSuggestion } from '../../../core/engine/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { ReasonChip } from '../../../shared/ui/ScoreRing.tsx';
import { ChampIcon, useGameData } from '../../database/index.ts';
import { EvidenceBars } from './EvidenceBars.tsx';

export function BanPanel({ bans }: { bans: BanSuggestion[] }) {
  const t = useT();
  const data = useGameData();
  if (!bans.length) return null;
  // Nothing known about what the player plays: the list is only what is popular.
  const generic = bans.every((b) => b.evidence === 1);
  return (
    <section className="panel ban-panel">
      <div className="panel-title"><h2>{t('ban.title')}</h2><span className="muted small">{t(generic ? 'ban.improve' : 'ban.hint')}</span></div>
      <div className="ban-list">
        {bans.map((b) => (
          <div className="ban-card" key={b.id}>
            <ChampIcon id={b.id} />
            <div className="ban-main">
              <div className="option-name"><strong>{data.champName(b.id)}</strong><EvidenceBars evidence={b.evidence} /></div>
              <div className="chips">{b.reasons.slice(0, 2).map((r) => <ReasonChip key={r.key} reason={{ key: r.key, params: r.params }} />)}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
