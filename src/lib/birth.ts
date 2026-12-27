/**
 * The viewer's birth data, kept only in their own browser and never sent
 * anywhere. Coordinates are rounded to two decimals (~1 km), which moves the
 * rising degree by less than a minute of arc.
 */
import { isValidBirth, type BirthData } from './birthchart';

const KEY = '777_birth';
const listeners = new Set<() => void>();

function readRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): BirthData | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as BirthData;
    const b: BirthData = {
      date: String(v.date),
      time: v.time === null ? null : String(v.time),
      lat: Number(v.lat),
      lon: Number(v.lon),
      tz: String(v.tz),
      ...(v.place ? { place: String(v.place) } : {}),
    };
    return isValidBirth(b) ? b : null;
  } catch {
    return null;
  }
}

let snapshotRaw: string | null = null;
let snapshot: BirthData | null = null;
// Where storage is blocked, the birth data still works for this session.
let memory: BirthData | null = null;

export function getBirthSnapshot(): BirthData | null {
  const raw = readRaw();
  if (raw === null && memory) return memory;
  if (raw !== snapshotRaw) {
    snapshotRaw = raw;
    snapshot = parse(raw);
  }
  return snapshot;
}

export function getServerBirth(): BirthData | null {
  return null;
}

export function subscribeBirth(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Saves (or with null, forgets) the birth data. Returns false if storage is unavailable. */
export function setBirth(b: BirthData | null): boolean {
  const round = (n: number) => Math.round(n * 100) / 100;
  memory = b ? { ...b, lat: round(b.lat), lon: round(b.lon) } : null;
  let ok = true;
  try {
    if (memory) localStorage.setItem(KEY, JSON.stringify(memory));
    else localStorage.removeItem(KEY);
  } catch {
    ok = false;
  }
  listeners.forEach((l) => l());
  return ok;
}
