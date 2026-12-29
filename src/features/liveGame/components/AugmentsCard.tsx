// ARAM: Mayhem: the player marks the augments they already chose, and the build and the widget
// follow. It never says which augment to choose.
import { useState } from 'react';
import { AUGMENT_IDS } from '../../../core/engine/knowledge/augments.ts';
import { useService } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { LiveGameService } from '../LiveGameService.ts';

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// used: the marked augments that speak for an item of the build.
export function AugmentsCard({ chosen, used }: { chosen: number[]; used: number[] }) {
  const t = useT();
  const live = useService(LiveGameService);
  const [query, setQuery] = useState('');
  const name = (id: number) => t(`augment.${id}`);
  const found = AUGMENT_IDS.filter((id) => !chosen.includes(id) && plain(name(id)).includes(plain(query.trim())))
    .sort((a, b) => name(a).localeCompare(name(b)));
  const add = (id: number) => { live.setAugments([...chosen, id]); setQuery(''); };
  return (
    <div className="card augments">
      <div className="card-kicker">{t('mayhem.augments')}</div>
      {chosen.length ? (
        <div className="chips">
          {chosen.map((id) => (
            <button key={id} className={`chip ${used.includes(id) ? 'plus' : ''}`} title={t(used.includes(id) ? 'mayhem.augmentRemove' : 'mayhem.augmentUnused')}
              aria-label={`${t('mayhem.augmentRemove')}: ${name(id)}`} onClick={() => live.setAugments(chosen.filter((x) => x !== id))}>{name(id)} ×</button>
          ))}
        </div>
      ) : null}
      <input className="input search" placeholder={t('mayhem.augmentSearch')} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips augment-list">
        {found.map((id) => <button key={id} className="chip" onClick={() => add(id)}>{name(id)}</button>)}
        {found.length ? null : <span className="muted small">{t('mayhem.augmentNone')}</span>}
      </div>
      <p className="muted small">{t('mayhem.augmentsHint')}</p>
    </div>
  );
}
