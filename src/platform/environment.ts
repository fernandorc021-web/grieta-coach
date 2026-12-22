// Where the app runs: inside Tauri or in a plain browser (vite dev server for UI work, where
// the native side is missing), plus the development switches read by Rust.
import { isTauri } from '@tauri-apps/api/core';
import { commands, type DevOptions } from './commands.ts';

export const insideTauri = () => isTauri();

// A release build without the debug switches; development builds report `import.meta.env.DEV`.
export const isPackaged = () => !import.meta.env.DEV;

// Updates come from this fork's own signed releases (plugins.updater in tauri.conf.json); the
// updater of the original project must never replace this app.
export const UPDATES_ENABLED = true;

// Where the patch statistics are published; null until they are. The address also needs an entry
// in the http permission of src-tauri/capabilities/main.json.
export const STATS_URL: string | null = null;

export async function devOptions(): Promise<DevOptions> {
  try { return await commands.devOptions(); } catch { return { live: false, roster: null }; }
}

export const liveGameData = () => commands.liveGameData();
