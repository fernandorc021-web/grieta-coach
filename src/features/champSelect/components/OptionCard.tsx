// One of the three main answers of the draft (counter, team, safe) with its two best reasons.
import type { PickOption } from '../../../core/engine/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { ReasonChip, ScoreRing } from '../../../shared/ui/ScoreRing.tsx';
import { ChampIcon, useGameData } from '../../database/index.ts';
import type { DraftModel } from '../draftModel.ts';
import { useRecActions } from '../hooks/useRecActions.ts';
import { EvidenceBars } from './EvidenceBars.tsx';

export function OptionCard({ option, model, opponent }: { option: PickOption; model: DraftModel; opponent: string | null }) {
  const t = useT();
  const data = useGameData();
  const { showBuild, showChampion } = useRecActions(model, opponent);
  const { kind, pick, reasons } = option;
  return (
    <article className={`option-card ${kind}`}>
      <h3 className="option-kind" title={t(`pick.${kind}Hint`, { champ: opponent || '' })}>{t(`pick.${kind}`)}</h3>
      <div className="option-head">
        <ChampIcon id={pick.id} size="lg" onClick={() => showChampion(pick.id)} />
        <EvidenceBars evidence={pick.evidence} />
        <ScoreRing score={pick.score} />
      </div>
      <strong className="option-champ">{data.champName(pick.id)}</strong>
      <div className="chips">{reasons.slice(0, 2).map((r) => <ReasonChip key={r.key} reason={r} />)}</div>
      <button className="btn small" onClick={() => showBuild(pick.id)}>{t('draft.showBuild')}</button>
    </article>
  );
}
