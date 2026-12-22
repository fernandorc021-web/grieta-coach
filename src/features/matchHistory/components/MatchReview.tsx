// The review of a finished game: the player's score and place among the ten, each figure
// against what the role usually has, what went well, what to improve, and the build.
import type { CompactGame, CompactPlayer } from '../../../core/matches/types.ts';
import { highlights } from '../../../core/review/reviewGame.ts';
import type { PlayerReview } from '../../../core/review/types.ts';
import { useT } from '../../../shared/i18n/useT.ts';
import { ScoreRing } from '../../../shared/ui/ScoreRing.tsx';
import { metricParams } from '../reviewText.ts';
import { BuildComparison } from './BuildComparison.tsx';
import { MetricBars } from './MetricBars.tsx';

export function MatchReview({ game, me, reviews }: { game: CompactGame; me: CompactPlayer; reviews: PlayerReview[] }) {
  const t = useT();
  const review = reviews.find((r) => r.pid === me.pid);
  if (!review) return null;
  const { strong, improve } = highlights(review);
  return (
    <section className="review">
      <div className="review-head">
        <ScoreRing score={review.score} title={t('review.score')} />
        <div>
          <h3>{t('review.title')} · {t('review.rank', { n: review.rank })}</h3>
          <p className="muted small">{t('review.hint')}</p>
        </div>
      </div>
      <div className="review-grid">
        <MetricBars metrics={review.metrics} />
        <div className="review-notes">
          {strong.length ? <><div className="card-kicker">{t('review.strong')}</div><ul className="tips good">{strong.map((m) => <li key={m.key}>{t(`review.good.${m.key}`, metricParams(m))}</li>)}</ul></> : null}
          <div className="card-kicker">{t('review.improve')}</div>
          {improve.length ? <ul className="tips">{improve.map((m) => <li key={m.key}>{t(`review.tip.${m.key}`, metricParams(m))}</li>)}</ul>
            : <p className="muted small">{t('review.nothing')}</p>}
        </div>
      </div>
      <BuildComparison game={game} me={me} />
    </section>
  );
}
