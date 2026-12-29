// The support item to choose at the end of the World Atlas quest, why, and the alternative.
import type { SupportItem } from '../../../core/engine/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { ItemIcon, useGameData } from '../../database/index.ts';

export function SupportItemRow({ support }: { support: SupportItem }) {
  const t = useT();
  const data = useGameData();
  const other = data.item(support.alternative);
  return (
    <div className="build-item">
      <ItemIcon id={support.id} />
      <div>
        <div className="build-item-name">{data.item(support.id)?.name}</div>
        <div className="chips">
          {support.reasons.map((r) => <span key={r.key} className="chip">{t(r.key, r.params)}</span>)}
          {other ? <span className="chip teal">{t('support.alternative', { name: other.name })}</span> : null}
        </div>
      </div>
    </div>
  );
}
