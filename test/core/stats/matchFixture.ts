// Ranked matches as Riot's match-v5 gives them, with only the fields the statistics read.
export const POSITIONS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

export interface MatchShape { blue?: number[]; red?: number[]; blueWins?: boolean; version?: string; duration?: number; bans?: number[]; remake?: boolean; positions?: string[] }

export function rawMatch({ blue = [1, 2, 3, 4, 5], red = [11, 12, 13, 14, 15], blueWins = true, version = '16.24.1.1', duration = 1800, bans = [], remake = false, positions = POSITIONS }: MatchShape = {}) {
  const side = (ids: number[], teamId: number, win: boolean) => ids.map((championId, i) => ({ championId, teamId, win, teamPosition: positions[i], gameEndedInEarlySurrender: remake }));
  return {
    info: {
      gameVersion: version, gameDuration: duration,
      participants: [...side(blue, 100, blueWins), ...side(red, 200, !blueWins)],
      teams: [{ bans: bans.map((championId) => ({ championId })) }, { bans: [] }],
    },
  };
}
