import {
  SIGN_RULER,
  alignment,
  currentHour,
  cyclesNow,
  dignity,
  isRetrograde,
  mostAlignedDate,
  planetSign,
} from '@/lib/cycles';
import { cyclePlanet, evaluationTime, parseTiming, planetaryHours, qualifyingDays, voidsOn } from '@/lib/timing';
import correspondencesData from '@/data/correspondences.json';
import ifaData from '@/data/correspondences_ifa_yoruba.json';
import worldData from '@/data/correspondences_world.json';
import animalsData from '@/data/correspondences_animals.json';
import type { Correspondence } from '@/lib/types';

// jest.global-setup.js pins TZ=America/Los_Angeles.
const all = [
  ...(correspondencesData as Correspondence[]),
  ...(ifaData as Correspondence[]),
  ...(worldData as Correspondence[]),
  ...(animalsData as Correspondence[]),
];
const record = (key: string) => all.find((c) => (c.intentId ?? c.entityId) === key)!;
const LA = { lat: 34.05, lon: -118.24 };
const net = (a: { inHarmony: number; against: number }) => a.inHarmony - a.against;

describe('rulers and dignities', () => {
  it('give each sign its traditional ruler', () => {
    expect([SIGN_RULER.Aries, SIGN_RULER.Taurus, SIGN_RULER.Cancer, SIGN_RULER.Leo]).toEqual(['Mars', 'Venus', 'Moon', 'Sun']);
    expect([SIGN_RULER.Scorpio, SIGN_RULER.Aquarius, SIGN_RULER.Pisces]).toEqual(['Mars', 'Saturn', 'Jupiter']);
  });

  it('judge a planet by its sign', () => {
    expect(dignity('Venus', 'Libra')).toBe('domicile');
    expect(dignity('Venus', 'Pisces')).toBe('exaltation');
    expect(dignity('Venus', 'Aries')).toBe('detriment');
    expect(dignity('Venus', 'Virgo')).toBe('fall');
    expect(dignity('Mercury', 'Virgo')).toBe('domicile'); // its own sign and its exaltation
    expect(dignity('Saturn', 'Aries')).toBe('fall');
    expect(dignity('Jupiter', 'Leo')).toBe('peregrine');
  });

  it('place the planets where they were', () => {
    // Mercury was retrograde 1–25 April 2024; Jupiter in Cancer from June 2025; Saturn in Pisces through 2024.
    expect(isRetrograde('Mercury', new Date('2024-04-10T12:00Z'))).toBe(true);
    expect(isRetrograde('Mercury', new Date('2024-04-30T12:00Z'))).toBe(false);
    expect(planetSign('Jupiter', new Date('2025-07-01T12:00Z'))).toBe('Cancer');
    expect(planetSign('Saturn', new Date('2024-06-01T12:00Z'))).toBe('Pisces');
    expect(isRetrograde('Sun', new Date())).toBe(false);
  });
});

describe('the working’s planet', () => {
  it('comes from the record, through the old ruler for a modern planet', () => {
    expect(cyclePlanet('Venus')).toEqual({ planet: 'Venus' });
    expect(cyclePlanet('Pluto')).toEqual({ planet: 'Mars', via: 'Pluto' });
    expect(cyclePlanet('Saturn/Neptune')).toEqual({ planet: 'Saturn' });
    expect(cyclePlanet('Earth')).toBeUndefined();
    expect(parseTiming(record('love')).planet).toBe('Venus');
  });

  it('is left out where the tradition keeps its own calendar', () => {
    expect(parseTiming(record('ogun')).planet).toBeUndefined(); // Lucumí
    expect(parseTiming(record('zodiac-horse')).planet).toBeUndefined(); // the sixty-day cycle
    expect(parseTiming(record('lakshmi')).planet).toBeUndefined(); // the Panchang
  });
});

describe('alignment of a moment', () => {
  it('marks each cycle in harmony, against, or neither', () => {
    // Friday 12 March 2027, 9 pm: the Moon in Taurus and the Sun in Pisces.
    const a = alignment('Venus', new Date(2027, 2, 12, 21), ['waxing', 'full']);
    const by = Object.fromEntries(a.layers.map((l) => [l.cycle, l]));
    expect(by.day).toMatchObject({ label: 'Friday · Venus', aligned: true });
    expect(by.moon).toMatchObject({ label: 'Moon in Taurus · Venus', aligned: true });
    expect(by.phase.aligned).toBe(true);
    expect(by.sun).toMatchObject({ label: 'Sun in Pisces · Jupiter, where Venus is exalted', aligned: true });
    expect(a.inHarmony).toBe(4);
  });

  it('judges the luminaries by their own sign', () => {
    // The Sun in Capricorn is neither strong nor weak; in August it is in its own sign, Leo.
    const winter = alignment('Sun', new Date(2026, 11, 27, 12)).layers.find((l) => l.cycle === 'sun')!;
    expect(winter).toMatchObject({ label: 'Sun in Capricorn', aligned: null });
    const leo = alignment('Sun', new Date(2027, 7, 1, 12)).layers.find((l) => l.cycle === 'sun')!;
    expect(leo).toMatchObject({ label: 'Sun in Leo — its own sign', aligned: true });
    expect(alignment('Sun', new Date(2027, 7, 1, 12)).layers.some((l) => l.cycle === 'planet')).toBe(false);
  });

  it('counts a retrograde planet against the working', () => {
    const a = alignment('Mercury', new Date('2024-04-10T19:00Z'));
    expect(a.layers.find((l) => l.cycle === 'motion')).toMatchObject({ label: 'Mercury retrograde', aligned: false });
  });

  it('adds the planetary hour now, at a place', () => {
    const now = new Date(2026, 11, 27, 15);
    const hour = currentHour(now, LA.lat, LA.lon)!;
    const today = planetaryHours(now, LA.lat, LA.lon)!;
    expect(today.some((h) => h.index === hour.index && h.planet === hour.planet)).toBe(true);
    const a = cyclesNow('Venus', now, LA);
    expect(a.layers[0]).toMatchObject({ cycle: 'hour', label: `Hour of ${hour.planet}` });
    // Before dawn, the hour is the previous day's night hour.
    const early = currentHour(new Date(2026, 11, 27, 3), LA.lat, LA.lon)!;
    expect(early.night).toBe(true);
  });
});

describe('the most aligned date', () => {
  it('is the best-aligned qualifying day, never a void one', () => {
    for (const id of ['love', 'courage', 'protection', 'wisdom']) {
      const plan = parseTiming(record(id));
      const from = new Date(2026, 11, 27, 10);
      const best = mostAlignedDate(plan, from)!;
      const candidates = qualifyingDays(plan, from, 180).filter(
        (ev) => !voidsOn(plan, ev.suggestion.date).voidAtWorking || ev.fixedOccasion
      );
      expect(candidates.map((c) => c.suggestion.date.getTime())).toContain(best.date.getTime());
      for (const c of candidates) {
        const a = alignment(plan.planet!, evaluationTime(c.suggestion.date, plan.timeOfDay), plan.moon);
        expect(net(a)).toBeLessThanOrEqual(net(best.alignment));
      }
    }
  });

  it('finds the Friday when the Moon is in Taurus for love', () => {
    const best = mostAlignedDate(parseTiming(record('love')), new Date(2026, 11, 27, 10))!;
    expect(best.date.toDateString()).toBe('Fri Mar 12 2027');
    expect([best.alignment.inHarmony, best.alignment.against]).toEqual([4, 0]);
  });

  it('is not offered for fixed dates or other traditions’ calendars', () => {
    expect(mostAlignedDate(parseTiming(record('samhain')), new Date(2026, 11, 27))).toBeUndefined();
    expect(mostAlignedDate(parseTiming(record('ogun')), new Date(2026, 11, 27))).toBeUndefined();
  });
});
