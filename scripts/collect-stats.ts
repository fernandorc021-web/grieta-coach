// Collects the statistics of the current patch from the Riot API into one file for the app:
//   npm run collect-stats -- --platforms LA2,LA1 --matches 5000 --out <data folder>/stats
// The key comes only from RIOT_API_KEY (or the ignored .env file). The run can be stopped with
// Ctrl+C and continued later; its state stays in stats-work/ and is never published.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { patchOf } from '../src/core/stats/aggregate.ts';
import { Collector, newState, type CollectorState } from '../src/core/stats/collector/Collector.ts';
import { KeyRejectedError, PLATFORMS, RiotApi, TIERS } from '../src/core/stats/collector/RiotApi.ts';

const DAY = 86400;
const SAVE_EVERY = 100;
const root = path.join(import.meta.dirname, '..');

const { values } = parseArgs({
  options: {
    platforms: { type: 'string', default: 'LA2,LA1' },
    tiers: { type: 'string', default: 'PLATINUM,EMERALD,DIAMOND' },
    matches: { type: 'string', default: '5000' },
    days: { type: 'string', default: '14' },
    patch: { type: 'string' },
    out: { type: 'string', default: path.join(root, 'stats-out') },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function list(name: string, text: string, allowed: string[]): string[] {
  const items = text.toUpperCase().split(',').map((s) => s.trim()).filter(Boolean);
  const wrong = items.filter((i) => !allowed.includes(i));
  if (!items.length || wrong.length) fail(`--${name}: valor no válido ${wrong.join(', ')}. Opciones: ${allowed.join(', ')}`);
  return items;
}

function positive(name: string, text: string): number {
  const n = Number(text);
  return Number.isInteger(n) && n > 0 ? n : fail(`--${name}: debe ser un número entero mayor que 0`);
}

// Written aside and renamed, so the app never reads half a file.
function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(value));
  fs.renameSync(`${file}.tmp`, file);
}

const key = process.env.RIOT_API_KEY?.trim() || fail('Falta la clave: crea el archivo .env en la carpeta del proyecto con una línea RIOT_API_KEY=tu-clave (https://developer.riotgames.com).');
const platforms = list('platforms', values.platforms, PLATFORMS);
const tiers = list('tiers', values.tiers, TIERS);
const target = positive('matches', values.matches);
const days = positive('days', values.days);

async function currentPatch(): Promise<string> {
  const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
  if (!res.ok) fail(`No se pudo leer el parche actual (HTTP ${res.status}); indícalo con --patch 16.24`);
  return patchOf((await res.json())[0]);
}

const patch = values.patch || await currentPatch();
if (!/^\d+\.\d+$/.test(patch)) fail('--patch: debe ser como 16.24');
const stateFile = path.join(root, 'stats-work', `${patch}.json`);
const state: CollectorState = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : newState(patch);
const start = state.stats.matches;

let stop = false;
process.on('SIGINT', () => { stop = true; console.log('\nTerminando y guardando…'); });

const clock = { now: () => Date.now(), sleep: (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); }) };
const collector = new Collector(new RiotApi(key, fetch, clock), state, {
  platforms,
  tiers,
  since: Math.floor(Date.now() / 1000) - days * DAY,
  shouldStop: () => stop || state.stats.matches - start >= target,
  onMatch: (matches) => {
    process.stdout.write(`\rParche ${patch}: ${matches} partidas`);
    if (matches % SAVE_EVERY === 0) save();
  },
});

function save() {
  state.stats.builtAt = new Date().toISOString();
  writeJson(stateFile, collector.snapshot());
  if (!state.stats.matches) return;
  writeJson(path.join(values.out, `${patch}.json`), state.stats);
  writeJson(path.join(values.out, 'latest.json'), state.stats);
}

console.log(`Recogiendo hasta ${target} partidas nuevas del parche ${patch} en ${platforms.join(', ')} (${tiers.join(', ')}). Ctrl+C para parar.`);
try {
  await collector.run();
} catch (e) {
  if (!(e instanceof KeyRejectedError)) throw e;
  console.error('\nRiot rechazó la clave: está mal copiada o ya venció (las de desarrollo duran 24 horas).');
  process.exitCode = 1;
} finally { save(); }
console.log(state.stats.matches ? `\nListo: ${state.stats.matches} partidas (${state.stats.matches - start} nuevas) en ${path.resolve(values.out)}` : '\nNo se recogió ninguna partida.');
