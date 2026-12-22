// The game's window mode, kept in the client's game settings. The widget cannot show over
// a full screen game, so the player may switch to borderless with one click.
import type { Lcu } from './types.ts';

const SETTINGS = '/lol-game-settings/v1/game-settings';
const FULL_SCREEN = 0;
const BORDERLESS = 2;

// 'unchanged' when the widget can already show (borderless or windowed); 'failed' when the
// client did not keep the change. A match in progress takes it only from the next one on.
export async function setBorderless(lcu: Lcu): Promise<'changed' | 'unchanged' | 'failed'> {
  const mode = async (): Promise<unknown> => (await lcu.get(SETTINGS))?.General?.WindowMode;
  const before = await mode();
  if (typeof before !== 'number') return 'failed';
  if (before !== FULL_SCREEN) return 'unchanged';
  await lcu.request('PATCH', SETTINGS, { General: { WindowMode: BORDERLESS } });
  await lcu.request('POST', '/lol-game-settings/v1/save');
  return (await mode()) === BORDERLESS ? 'changed' : 'failed';
}
