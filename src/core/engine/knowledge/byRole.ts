// A value of the champion knowledge that can depend on the role: { ANY: …, MIDDLE: … }.
export type ByRole<T> = T | Partial<Record<'ANY' | 'TOP' | 'JUNGLE' | 'MIDDLE' | 'BOTTOM' | 'SUPPORT', T>>;

export function forRole<T>(value: ByRole<T> | undefined, role: string | null): T | null {
  if (value === undefined) return null;
  if (typeof value !== 'object' || value === null) return value as T;
  const map = value as Partial<Record<string, T>>;
  return (role && map[role]) || map.ANY || null;
}
