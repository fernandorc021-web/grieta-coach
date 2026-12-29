// One champion the player can have in ARAM: score, how much backs it, its reasons and its build.
import type { BenchPick } from '../../../core/engine/aram/rankBench.ts';
import { useService } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { cx } from '../../../shared/lib/format.ts';
import { Navigator } from '../../../shared/lib/Navigator.ts';
import { ReasonChip, ScoreRing } from '../../../shared/ui/ScoreRing.tsx';
import { BuildService } from '../../builds/index.ts';
import { ChampIcon, useGameData } from '../../database/index.ts';
import { EvidenceBars } from './EvidenceBars.tsx';

const SHOWN = 3;

export function BenchCard({ pick, mayhem }: { pick: BenchPick; mayhem: boolean }) {
  const t = useT();
  const data = useGameData();
  const nav = useService(Navigator);
  const builds = useService(BuildService);
  const showBuild = () => {
    builds.setTarget({ championId: pick.id, enemyId: null, role: null, aram: true, mayhem });
    nav.navigate('build');
  };
  return (
    <article className={cx('option-card', pick.current && 'team')}>
      <div className="option-head">
        <ChampIcon id={pick.id} size="lg" onClick={() => nav.navigate('champion', { id: pick.id })} />
        <EvidenceBars evidence={pick.evidence} />
        <ScoreRing score={pick.score} />
      </div>
      <div className="bench-name">
        <strong className="option-champ">{data.champName(pick.id)}</strong>
        {pick.current ? <span className="chip teal">{t('aram.yours')}</span> : null}
      </div>
      <div className="chips">
        {pick.reasons.length ? pick.reasons.slice(0, SHOWN).map((r) => <ReasonChip key={r.key} reason={r} />) : <span className="muted small">{t('aram.noReasons')}</span>}
      </div>
      <button className="btn small" onClick={showBuild}>{t('draft.showBuild')}</button>
    </article>
  );
}
