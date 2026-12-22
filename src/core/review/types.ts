// Post-game review of one game: how each player did against what their role usually does in
// that same game. It only ever describes a single game: nothing is added up over games, so it
// is no substitute for the ranked ladder.
import type { TextKey } from '../shared/json.ts';

export type MetricKey = 'participation' | 'deaths' | 'damage' | 'taken' | 'gold' | 'cs' | 'vision';

export interface Metric {
  key: MetricKey;
  value: number;
  // What the player's role would have in this game.
  expected: number;
  // 0–100, 60 when the value is as expected.
  points: number;
  weight: number;
}

export interface PlayerReview {
  pid: number;
  score: number;
  // 1 = best of the ten.
  rank: number;
  metrics: Metric[];
}

export type ItemVerdict = 'planned' | 'situational' | 'other';

export interface BuildReview {
  bought: { id: number; verdict: ItemVerdict }[];
  // Recommended items that would have taken the place of the unplanned ones.
  missing: { id: number; reasons: TextKey[] }[];
}
