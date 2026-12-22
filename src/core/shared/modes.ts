// ARAM and its variants. Mayhem is called KIWI by the client and the game; both are played on
// the Howling Abyss with a bench, one lane and no roles.
export const ARAM_QUEUES = [450, 100, 2400];
export const MAYHEM_QUEUE = 2400;

export const isMayhem = (gameMode: string | null | undefined) => !!gameMode && gameMode.startsWith('KIWI');
export const isAram = (gameMode: string | null | undefined) => !!gameMode && (gameMode.startsWith('ARAM') || isMayhem(gameMode));
