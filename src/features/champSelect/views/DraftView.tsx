// Draft view: both teams (live from champion select or set by hand) around what matters now —
// bans and picks until the player locks in, then the team plan — with the player's setup.
import { ROLES } from '../../../core/data/types.ts';
import { useService } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { ChampIcon, useChampionPicker } from '../../database/index.ts';
import { ChampSelectService } from '../ChampSelectService.ts';
import { BanPanel } from '../components/BanPanel.tsx';
import { CompositionPanel } from '../components/CompositionPanel.tsx';
import { DraftHeader } from '../components/DraftHeader.tsx';
import { DraftSetup } from '../components/DraftSetup.tsx';
import { PickPanel } from '../components/PickPanel.tsx';
import { TeamSlot } from '../components/TeamSlot.tsx';
import { TeamTipsPanel } from '../components/TeamTipsPanel.tsx';
import { useDraft } from '../hooks/useDraft.ts';

export function DraftView({ unsupported }: { unsupported: boolean }) {
  const t = useT();
  const service = useService(ChampSelectService);
  const pick = useChampionPicker();
  const { model, opponent, picks, bans, notes, me, setup, client, manual } = useDraft();
  const setAlly = async (i: number) => {
    const id = await pick({ role: ROLES[i] });
    if (id !== null) service.setAlly(i, id || null);
  };
  const setEnemy = async (i: number) => {
    const id = await pick({ exclude: manual.theirTeam.filter(Boolean) });
    if (id !== null) service.setEnemy(i, id || null);
  };
  // Once locked in, runes and spells go first; a champion only shown keeps the picks on top.
  const locked = !!me?.locked;
  const setupPanel = setup && me ? <DraftSetup build={setup.build} guide={setup.guide} model={model} me={me} draft={client.draft} /> : null;
  const plan = <><CompositionPanel notes={notes} /><TeamTipsPanel notes={notes} /></>;
  return (
    <div className="draft">
      <DraftHeader model={model} />
      {unsupported ? <div className="panel mode-notice"><strong>{t('mode.unsupported')}</strong><span className="muted">{t('mode.unsupportedHint')}</span></div> : null}
      {locked ? setupPanel : null}
      {!model.live ? <p className="muted draft-hint">{t('draft.manualHint')}</p> : null}
      {model.bans.length ? <div className="bans"><span className="muted">{t('draft.bans')}</span>{model.bans.map((id) => <ChampIcon key={id} id={id} size="xs" banned />)}</div> : null}
      <div className="draft-grid">
        <section className="panel team allies">
          <h2>{t('draft.allies')}</h2>
          {model.allies.map((m, i) => <TeamSlot key={m.cellId} member={m} enemy={false} brief={m.championId ? notes.briefs[m.championId] : null} onClick={model.live ? undefined : () => { void setAlly(i); }} />)}
        </section>
        <div className="draft-main">
          <BanPanel bans={bans} />
          {locked && model.live ? plan : <PickPanel picks={picks} model={model} opponent={opponent} />}
        </div>
        <section className="panel team enemies">
          <h2>{t('draft.enemies')}</h2>
          {model.enemies.map((m, i) => (
            <TeamSlot key={m.cellId} member={m} enemy opponent={opponent} brief={m.championId ? notes.briefs[m.championId] : null}
              onClick={model.live ? undefined : () => { void setEnemy(i); }} onOpponent={() => service.setOpponent(m.championId)} />
          ))}
        </section>
      </div>
      {locked ? null : setupPanel}
      {locked && model.live ? null : plan}
    </div>
  );
}
