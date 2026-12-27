/**
 * Sharing a birth chart: a link that carries the birth data in plain words
 * (so whoever opens it sees the same chart, and can see what it holds), and
 * the reading of such a link.
 */
import { isValidBirth, type BirthData } from './birthchart';

export interface SharedChart {
  birth: BirthData;
  /** Whose chart it is, if the sender named it. */
  name?: string;
}

const clean = (s: string, max: number) => s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);

/** The address query that carries a chart: ?born=1985-03-21T14:15&at=39.1,-94.58&tz=America/Chicago&place=…&name=… */
export function chartQuery(b: BirthData, name?: string): string {
  const q = new URLSearchParams();
  q.set('born', b.time ? `${b.date}T${b.time}` : b.date);
  q.set('at', `${b.lat},${b.lon}`);
  q.set('tz', b.tz);
  if (b.place) q.set('place', b.place);
  if (name?.trim()) q.set('name', clean(name, 60));
  return q.toString();
}

/** The full link to a chart, on the page at `base` (the Sidereal tab's address, without query or hash). */
export const chartLink = (base: string, b: BirthData, name?: string) => `${base}?${chartQuery(b, name)}#birth-chart`;

/** The chart a link carries, if it carries a valid one. */
export function readSharedChart(search: string): SharedChart | null {
  const q = new URLSearchParams(search);
  const born = q.get('born');
  const at = q.get('at');
  const tz = q.get('tz');
  if (!born || !at || !tz) return null;
  const m = born.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/);
  const [lat, lon] = at.split(',').map(Number);
  if (!m) return null;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch {
    return null;
  }
  const place = q.get('place');
  const birth: BirthData = {
    date: m[1],
    time: m[2] ?? null,
    lat,
    lon,
    tz,
    ...(place ? { place: clean(place, 80) } : {}),
  };
  if (!isValidBirth(birth)) return null;
  const name = q.get('name');
  return { birth, ...(name && clean(name, 60) ? { name: clean(name, 60) } : {}) };
}
