// ARAM and Mayhem champion select: the bench compared with the player's champion, the team and
// its plan, and the runes and spells for the champion they have now.
import { useService, useStore } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { ClientService } from '../../client/index.ts';
import { BenchPanel } from '../components/BenchPanel.tsx';
import { CompositionPanel } from '../components/CompositionPanel.tsx';
import { DraftSetup } from '../components/DraftSetup.tsx';
import { TeamSlot } from '../components/TeamSlot.tsx';
import { TeamTipsPanel } from '../components/TeamTipsPanel.tsx';
import { useAramSelect } from '../hooks/useAramSelect.ts';

export function AramView() {
  const t = useT();
  const { mode } = useStore(useService(ClientService).store);
  const select = useAramSelect();
  const mayhem = mode?.key === 'mayhem';
  const head = (
    <div className="view-head">
      <h1>{t(mayhem ? 'mode.mayhem' : 'mode.aram')}</h1>
      {select ? <span className="chip teal">{t('draft.live')}</span> : null}
      {mayhem ? <span className="muted small">{t('mayhem.augmentsLater')}</span> : null}
    </div>
  );
  if (!select) return <div className="draft">{head}<div className="panel empty-state"><p>{t('aram.noSelect')}</p><p className="muted small">{t('aram.noSelectHint')}</p></div></div>;
  const { draft, model, me, bench, notes, build, guide } = select;
  return (
    <div className="draft">
      {head}
      <div className="aram-grid">
        <section className="panel team allies">
          <h2>{t('draft.allies')}</h2>
          {model.allies.map((m) => <TeamSlot key={m.cellId} member={m} enemy={false} brief={m.championId ? notes.briefs[m.championId] : null} />)}
        </section>
        <div className="draft-main">
          <BenchPanel bench={bench} choosing={draft.cards.length > 0} mayhem={mayhem} />
          {build && guide && me ? <DraftSetup build={build} guide={guide} model={model} me={me} draft={draft} /> : null}
        </div>
      </div>
      <CompositionPanel notes={notes} />
      <TeamTipsPanel notes={notes} />
    </div>
  );
}
