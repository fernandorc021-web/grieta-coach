// What a recommendation leads to: the champion's build against these enemies, or its page.
import { useService } from '../../../shared/hooks/services.tsx';
import { Navigator } from '../../../shared/lib/Navigator.ts';
import { BuildService } from '../../builds/index.ts';
import type { DraftModel } from '../draftModel.ts';

export function useRecActions(model: DraftModel, opponent: string | null) {
  const nav = useService(Navigator);
  const builds = useService(BuildService);
  return {
    showBuild(id: string) {
      builds.setTarget({ championId: id, enemyId: opponent, role: model.myRole, enemyIds: model.enemies.map((e) => e.championId).filter((x): x is string => !!x) });
      nav.navigate('build');
    },
    showChampion(id: string) { nav.navigate('champion', { id }); },
  };
}
