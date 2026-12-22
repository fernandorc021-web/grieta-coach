// Reads a statistics file, which may come from the network: anything malformed gives null.
import { ROLES } from '../data/types.ts';
import type { RawJson } from '../shared/json.ts';
import { STATS_SCHEMA, type PatchStats } from './types.ts';

const isCount = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isTally = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(isCount) && v[1] <= v[0];
const tallies = (v: unknown) => isRecord(v) && Object.values(v).every(isTally);
const strings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');

export function parseStats(text: string | null): PatchStats | null {
  let raw: RawJson;
  try { raw = JSON.parse(text || 'null'); } catch { return null; }
  const valid = isRecord(raw) && raw.schema === STATS_SCHEMA && typeof raw.patch === 'string' && /^\d+\.\d+$/.test(raw.patch)
    && typeof raw.builtAt === 'string' && isCount(raw.matches) && strings(raw.platforms) && strings(raw.tiers)
    && isRecord(raw.bans) && Object.values(raw.bans).every(isCount) && isRecord(raw.roles)
    && ROLES.every((r) => { const s = (raw.roles as RawJson)[r]; return isRecord(s) && tallies(s.champions) && tallies(s.pairs); });
  return valid ? raw as unknown as PatchStats : null;
}
