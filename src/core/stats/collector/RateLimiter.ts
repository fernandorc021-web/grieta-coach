// Keeps the requests to one Riot host under the limits of the key, e.g. 20 per second and 100
// per two minutes. The response headers give the real limits of the key in use.
export interface Clock { now(): number; sleep(ms: number): Promise<void> }

interface Window { limit: number; ms: number }

// The server's windows do not start when ours do.
const MARGIN_MS = 250;

export const parseLimits = (header: string): Window[] => header.split(',')
  .map((part) => part.split(':').map(Number))
  .filter(([limit, seconds]) => limit > 0 && seconds > 0)
  .map(([limit, seconds]) => ({ limit, ms: seconds * 1000 }));

export class RateLimiter {
  private readonly clock: Clock;
  private windows: Window[] = parseLimits('20:1,100:120');
  private sent: number[] = [];
  private pausedUntil = 0;

  constructor(clock: Clock) { this.clock = clock; }

  setLimits(header: string | null) {
    const windows = parseLimits(header || '');
    if (windows.length) this.windows = windows;
  }

  // After a 429 the host tells how long to wait.
  pause(ms: number) { this.pausedUntil = Math.max(this.pausedUntil, this.clock.now() + ms); }

  private waitTime(now: number): number {
    let wait = this.pausedUntil - now;
    for (const { limit, ms } of this.windows) {
      const oldest = this.sent[this.sent.length - limit];
      if (oldest !== undefined) wait = Math.max(wait, oldest + ms + MARGIN_MS - now);
    }
    return wait;
  }

  // Resolves when the next request may be sent.
  async take(): Promise<void> {
    for (let wait = this.waitTime(this.clock.now()); wait > 0; wait = this.waitTime(this.clock.now())) await this.clock.sleep(wait);
    this.sent.push(this.clock.now());
    const longest = Math.max(...this.windows.map((w) => w.limit));
    if (this.sent.length > longest) this.sent = this.sent.slice(-longest);
  }
}
