// What to pick: the lane opponent, the three main options and the rest of the ranking.
import type { CounterPick, PickOption } from '../../../core/engine/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { ChampIcon, useGameData } from '../../database/index.ts';
import type { DraftModel } from '../draftModel.ts';
import { OptionCard } from './OptionCard.tsx';
import { RecCard } from './RecCard.tsx';

interface Props { picks: { options: PickOption[]; others: CounterPick[] }; model: DraftModel; opponent: string | null }

export function PickPanel({ picks, model, opponent }: Props) {
  const t = useT();
  const opp = useGameData().champ(opponent);
  return (
    <section className="panel gold recs">
      <div className="panel-title">
        <h2>{t(opponent ? 'draft.recommendations' : 'draft.blindPicks')}</h2>
        <div className="spacer" />
        <span className="muted">{t('draft.laneOpponent')}</span>
        {opp ? <ChampIcon id={opponent} size="sm" /> : null}
        <strong className={opp ? 'opp-name' : 'muted'}>{opp ? opp.name : t('draft.noOpponent')}</strong>
      </div>
      {picks.options.length ? (
        <div className="option-grid">{picks.options.map((o) => <OptionCard key={o.kind} option={o} model={model} opponent={opponent} />)}</div>
      ) : <p className="muted">{t('draft.noResults')}</p>}
      {picks.others.length ? (
        <>
          <h3 className="others-title">{t('pick.others')}</h3>
          <div className="rec-list">{picks.others.map((r) => <RecCard key={r.id} rec={r} model={model} opponent={opponent} />)}</div>
        </>
      ) : null}
    </section>
  );
}
