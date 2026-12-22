// The score (0–100) and the place among the ten of every player of a finished game. The
// result of the game does not count: a good game in a defeat still shows as one.
import type { CompactGame, CompactPlayer } from '../matches/types.ts';
import { profileOf } from './roleProfiles.ts';
import type { Metric, MetricKey, PlayerReview } from './types.ts';

const REMAKE_SECONDS = 300;
const AS_EXPECTED = 60;
// Points for doubling (or halving) the expected value.
const PER_DOUBLING = 35;
// A player who soaks this much more damage than their role does is judged as the front line.
const FRONT_LINE = 1.25;

const MODES = ['CLASSIC', 'ARAM', 'KIWI'];
const FIELD: Record<Exclude<MetricKey, 'participation'>, (p: CompactPlayer) => number> = {
  deaths: (p) => p.d, damage: (p) => p.dmg, taken: (p) => p.taken, gold: (p) => p.gold, cs: (p) => p.cs, vision: (p) => p.vision,
};

const points = (ratio: number) => Math.min(100, Math.max(0, AS_EXPECTED + PER_DOUBLING * Math.log2(Math.max(0.01, ratio))));

function metricsOf(game: CompactGame, p: CompactPlayer): Metric[] {
  const teamKills = game.players.filter((x) => x.team === p.team).reduce((s, x) => s + x.k, 0);
  const out: Metric[] = [];
  for (const [name, { expected: factor, weight }] of Object.entries(profileOf(game.mode, p.pos))) {
    const key = name as MetricKey;
    if (key === 'participation') {
      if (teamKills) out.push({ key, value: (p.k + p.a) / teamKills, expected: factor, points: points((p.k + p.a) / teamKills / factor), weight });
      continue;
    }
    const read = FIELD[key];
    const mean = game.players.reduce((s, x) => s + read(x), 0) / game.players.length;
    if (!mean) continue;
    const value = read(p);
    const expected = mean * factor;
    // One more is added on both sides so that no deaths at all is not an infinite ratio.
    out.push({ key, value, expected, points: points(key === 'deaths' ? (expected + 1) / (value + 1) : value / expected), weight });
  }
  // Damage dealt and taken stand for the same job, so only one of them counts.
  const dealt = out.find((x) => x.key === 'damage');
  const taken = out.find((x) => x.key === 'taken');
  const front = !!dealt && !!taken && taken.value / taken.expected >= FRONT_LINE && taken.points > dealt.points;
  return out.filter((x) => x.key !== (front ? 'damage' : 'taken'));
}

// Null for games that cannot be compared: remakes, missing players, other modes.
export function reviewGame(game: CompactGame): PlayerReview[] | null {
  if (!game.full || game.players.length !== 10 || game.duration < REMAKE_SECONDS || !MODES.includes(game.mode || '') || game.type === 'bots') return null;
  const scored = game.players.map((p) => {
    const metrics = metricsOf(game, p);
    const weight = metrics.reduce((s, x) => s + x.weight, 0);
    return { pid: p.pid, metrics, exact: weight ? metrics.reduce((s, x) => s + x.points * x.weight, 0) / weight : 0 };
  }).sort((a, b) => b.exact - a.exact);
  return scored.map(({ pid, metrics, exact }, i) => ({ pid, metrics, score: Math.round(exact), rank: i + 1 }));
}

const GOOD = 75;
const POOR = 45;

// The figures that raised the score the most and those with the most room for improvement.
export function highlights(review: PlayerReview): { strong: Metric[]; improve: Metric[] } {
  const by = (sign: number) => (a: Metric, b: Metric) => sign * ((b.points - AS_EXPECTED) * b.weight - (a.points - AS_EXPECTED) * a.weight);
  return {
    strong: review.metrics.filter((x) => x.points >= GOOD).sort(by(1)).slice(0, 2),
    improve: review.metrics.filter((x) => x.points <= POOR).sort(by(-1)).slice(0, 2),
  };
}
