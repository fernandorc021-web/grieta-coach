// The widget's last row: own farm next to the lane opponent's (vision for a support) and when
// the dragon and Baron come back. All of it is on the game's own scoreboard.
import { objectiveTimers } from '../../../core/live/objectiveTimers.ts';
import type { PlayingGame } from '../../../core/live/types.ts';
import type { OverlaySettings } from '../../../core/settings/defaults.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { fmtMinutes } from '../../../shared/lib/format.ts';
import { csPerMin, type GameBuild } from '../../liveGame/index.ts';

const SOON_SECONDS = 60;

export function WidgetFacts({ game, model, settings }: { game: PlayingGame; model: GameBuild; settings: OverlaySettings }) {
  const t = useT();
  const timers = settings.objectives ? objectiveTimers(game) : [];
  // One lane for everybody (ARAM): there is no farm to compare.
  const farm = settings.farm && game.gameMode === 'CLASSIC';
  if (!farm && !timers.length) return null;
  const support = model.role === 'SUPPORT';
  const own = (support ? game.me.scores.wardScore : game.me.scores.creepScore) || 0;
  const rival = model.opp ? (support ? model.opp.scores.wardScore : model.opp.scores.creepScore) || 0 : null;
  return (
    <div className="w-facts">
      {farm ? (
        <span>{t(support ? 'overlay.vision' : 'overlay.cs')} <strong>{String(Math.round(own))}</strong>
          {support ? null : ` · ${csPerMin(own, game)}/min`}{rival !== null ? ` · ${t('overlay.rival', { n: Math.round(rival) })}` : null}</span>
      ) : null}
      {timers.map(({ key, left }) => (
        <span key={key}>{t(`overlay.${key}`)} <strong className={left === 0 ? 'up' : left <= SOON_SECONDS ? 'soon' : ''}>{left ? fmtMinutes(left) : t('overlay.up')}</strong></span>
      ))}
    </div>
  );
}
