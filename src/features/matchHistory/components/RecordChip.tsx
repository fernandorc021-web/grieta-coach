// Short "your history" chip for the Draft and Match views (nothing without games). In ARAM it
// or Mayhem it counts the player's games of that mode.
import { championRecord } from '../../../core/engine/history/learning.ts';
import { useService, useStore } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { recordOf } from '../historyModel.ts';
import { MatchHistoryService } from '../MatchHistoryService.ts';

interface Props { championId: string | null; enemyId: string | null; aram?: boolean; mayhem?: boolean }

export function RecordChip({ championId, enemyId, aram = false, mayhem = false }: Props) {
  const t = useT();
  const service = useService(MatchHistoryService);
  const { history } = useStore(service.store);
  const r = aram ? { ...championRecord(service.learnAram(mayhem), championId || ''), vsGames: 0, vsWins: 0 } : recordOf(history, championId, enemyId);
  if (!r.games) return null;
  const text = r.vsGames
    ? t('history.recordVs', { wins: r.wins, losses: r.games - r.wins, vsWins: r.vsWins, vsLosses: r.vsGames - r.vsWins, enemy: enemyId })
    : t('history.record', { wins: r.wins, losses: r.games - r.wins });
  const hint = mayhem ? 'mayhem.recordHint' : aram ? 'aram.recordHint' : 'history.recordHint';
  return <span className={`chip ${r.wins * 2 >= r.games ? 'plus' : 'minus'}`} title={t(hint)}>{text}</span>;
}
