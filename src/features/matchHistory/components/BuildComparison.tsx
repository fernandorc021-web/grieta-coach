// The items the player finished, each marked as recommended or not, and what the engine would
// have bought in place of the others.
import { useMemo } from 'react';
import type { CompactGame, CompactPlayer } from '../../../core/matches/types.ts';
import { reviewBuild } from '../../../core/review/reviewBuild.ts';
import { isAram, isMayhem } from '../../../core/shared/modes.ts';
import { useService } from '../../../shared/hooks/services.tsx';
import { useT } from '../../../shared/i18n/useT.ts';
import { ItemIcon, useGameData } from '../../database/index.ts';
import { MatchHistoryService } from '../MatchHistoryService.ts';

const MARK = { planned: '✓', situational: '✓', other: '·' };

export function BuildComparison({ game, me }: { game: CompactGame; me: CompactPlayer }) {
  const t = useT();
  const data = useGameData();
  const history = useService(MatchHistoryService);
  const review = useMemo(() => reviewBuild(data.db, game, me, isAram(game.mode) ? history.learnAram(isMayhem(game.mode)) : history.learnFrom()), [data, game, me, history]);
  if (!review) return null;
  return (
    <div className="review-build">
      <div className="card-kicker">{t('review.build')}</div>
      <div className="review-items">
        {review.bought.map(({ id, verdict }, i) => (
          <div key={`${id}-${i}`} className={`review-item ${verdict}`} title={t(`review.${verdict}`)}>
            <ItemIcon id={id} size="sm" /><span>{data.item(id)?.name}</span><b aria-label={t(`review.${verdict}`)}>{MARK[verdict]}</b>
          </div>
        ))}
      </div>
      {review.missing.length ? (
        <>
          <div className="muted small">{t('review.instead')}</div>
          <div className="review-items">
            {review.missing.map(({ id, reasons }) => (
              <div key={id} className="review-item instead">
                <ItemIcon id={id} size="sm" /><span>{data.item(id)?.name}{reasons[0] ? <em className="muted small">{t(reasons[0].key, reasons[0].params)}</em> : null}</span>
              </div>
            ))}
          </div>
          <p className="muted small">{t('review.buildHint')}</p>
        </>
      ) : review.bought.every((b) => b.verdict !== 'other') ? <p className="small">{t('review.match')}</p> : null}
    </div>
  );
}
