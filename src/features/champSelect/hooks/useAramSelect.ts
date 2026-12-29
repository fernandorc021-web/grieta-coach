// Everything the ARAM selection shows: the team, the player's champion against the cards and the
// bench, the team plan and the setup of the champion they have now.
import type { BenchPick } from '../../../core/engine/aram/rankBench.ts';
import type { RuneGuide } from '../../../core/engine/runes.ts';
import type { TeamNotes } from '../../../core/engine/team/teamNotes.ts';
import type { Build } from '../../../core/engine/types.ts';
import type { Draft } from '../../../core/lcu/types.ts';
import { useService, useStore } from '../../../shared/hooks/services.tsx';
import { useAsync } from '../../../shared/hooks/useAsync.ts';
import { BuildService } from '../../builds/index.ts';
import { ClientService } from '../../client/index.ts';
import { MatchHistoryService } from '../../matchHistory/index.ts';
import { aramModel, draftGuideQuery, teamQuery, type DraftModel, type Member } from '../draftModel.ts';

export interface AramSelect { draft: Draft; model: DraftModel; me: Member | undefined; bench: BenchPick[]; notes: TeamNotes; build: Build | null; guide: RuneGuide | null }

export function useAramSelect(): AramSelect | null {
  const builds = useService(BuildService);
  const { draft, lcu, mode } = useStore(useService(ClientService).store);
  const mayhem = mode?.key === 'mayhem';
  // The player's games of the mode change the comparison.
  const { matches } = useStore(useService(MatchHistoryService).store);
  const model = draft ? aramModel(draft) : null;
  const me = model?.allies.find((a) => a.isMe);
  const query = me?.championId ? { championId: me.championId, aram: true, mayhem } : null;
  const { value } = useAsync<Build | null>(() => (query ? builds.build(query) : Promise.resolve(null)), [query, lcu.connected, matches.games.length]);
  if (!draft || !model) return null;
  const current = me?.championId || null;
  const allyIds = model.allies.filter((a) => !a.isMe).map((a) => a.championId).filter((id): id is string => !!id);
  const build = value && value.championId === current ? value : null;
  return {
    draft, model, me,
    bench: builds.bench({ current, options: [...draft.cards, ...draft.bench], allyIds, mayhem }),
    notes: builds.team({ ...teamQuery(model), aram: true }),
    build,
    guide: build ? builds.runes(draftGuideQuery(build, model, null)) : null,
  };
}
