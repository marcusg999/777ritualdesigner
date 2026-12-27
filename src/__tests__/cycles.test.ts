import { nakshatraAt, rashiOf, siderealLongitude } from '@/lib/jyotish';
import {
  chandraLayer,
  SIGN_RULER,
  alignment,
  alignmentFor,
  alignmentNow,
  chineseAlignment,
  skyPositions,
  currentHour,
  cyclesNow,
  vedicTerms,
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
        const a = alignment(plan.planet!, evaluationTime(c.suggestion.date, plan.timeOfDay), plan.moon, vedicTerms(plan));
        expect(net(a)).toBeLessThanOrEqual(net(best.alignment));
      }
    }
  });

  it('finds the Friday when Venus is strong and the Moon in a mansion of love', () => {
    const best = mostAlignedDate(parseTiming(record('love')), new Date(2026, 11, 27, 10))!;
    expect(best.date.toDateString()).toBe('Fri May 14 2027');
    expect(best.alignment.layers.filter((l) => l.aligned).map((l) => l.label)).toEqual([
      'Friday · Venus', 'Waxing Gibbous, as the working asks', 'Sun in Taurus · Venus', 'Venus in Taurus — its own sign',
      'Moon in Purva Phalguni, mansion of Bhaga',
    ]);
    expect(best.alignment.against).toBe(0);
  });

  it('times a banishing by a sharp mansion of the Moon', () => {
    const best = mostAlignedDate(parseTiming(record('banishing')), new Date(2026, 11, 27, 10))!;
    expect(best.alignment.layers.find((l) => l.cycle === 'nakshatra')).toMatchObject({ aligned: true });
    expect(best.alignment.layers.find((l) => l.cycle === 'nakshatra')!.label).toMatch(/sharp|fierce/);
  });

  it('is not offered for fixed dates or other traditions’ calendars', () => {
    expect(mostAlignedDate(parseTiming(record('samhain')), new Date(2026, 11, 27))).toBeUndefined();
    expect(mostAlignedDate(parseTiming(record('ogun')), new Date(2026, 11, 27))).toBeUndefined();
  });
});

describe('the Hindu calendar', () => {
  const DELHI = { lat: 28.61, lon: 77.21 };
  const from = new Date(2026, 11, 27, 10);
  const best = (id: string) => mostAlignedDate(parseTiming(record(id)), from, { place: DELHI })!;
  const labels = (a: { layers: Array<{ label: string; aligned: boolean | null }> }) =>
    a.layers.filter((l) => l.aligned).map((l) => l.label);

  it('finds the day the deity’s weekday, tithi and festival meet', () => {
    // Maha Shivaratri, with the Moon in a mansion that suits the work, outranks a Monday's Masik Shivaratri.
    expect(best('shiva').date.toDateString()).toBe('Sat Mar 06 2027');
    expect(labels(best('shiva').alignment)).toContain('Maha Shivaratri');
    expect(best('lakshmi').date.toDateString()).toBe('Fri Jan 22 2027');
    expect(labels(best('lakshmi').alignment)).toEqual(['Friday · Lakshmi’s day', 'Purnima, the full moon']);
    expect(best('ganesha').festival?.name).toBe('Angaraki Sankashti Chaturthi');
  });

  it('puts a festival above a weekday and a tithi together', () => {
    // Saraswati has no weekday of her own; Vasant Panchami is hers above all.
    expect(best('saraswati').festival?.name).toBe('Vasant Panchami');
  });

  it('reads the cycles now', () => {
    const now = alignmentNow(parseTiming(record('ganesha')), new Date(2026, 11, 27, 15), DELHI)!;
    expect(now.for).toBe('Ganesha');
    expect(now.layers.map((l) => l.cycle)).toEqual(['day', 'tithi', 'nakshatra']);
  });
});

describe('the Chinese calendar', () => {
  it('judges an animal’s own day by the Five Phases', () => {
    // 2027-01-21 is 庚子: Metal feeds the Rat's Water.
    const rat = chineseAlignment(0, new Date(2027, 0, 21, 21));
    expect(rat.layers[0]).toMatchObject({ cycle: 'day', label: '庚子 · Metal feeds the Rat’s Water', aligned: true });
    // A Water Horse day: Water masters the Horse's Fire.
    const horse = chineseAlignment(6, new Date(2027, 0, 3, 21));
    expect(horse.layers[0]).toMatchObject({ label: '壬午 · Water masters the Horse’s Fire', aligned: false });
  });

  it('reads the month and the year as own, trine, friend or clash', () => {
    const rat = chineseAlignment(0, new Date(2026, 11, 27, 12));
    expect(rat.layers.find((l) => l.cycle === 'month')).toMatchObject({ label: 'The Rat’s own month', aligned: true });
    expect(rat.layers.find((l) => l.cycle === 'year')).toMatchObject({ label: 'The Horse’s year, its clash', aligned: false });
    const horse = chineseAlignment(6, new Date(2026, 11, 27, 12));
    expect(horse.layers.find((l) => l.cycle === 'year')!.aligned).toBeNull(); // its own year: a testing one
  });

  it('adds the double hour now', () => {
    const now = alignmentNow(parseTiming(record('zodiac-rat')), new Date(2026, 11, 27, 15))!;
    // 3–5 pm is the Monkey's hour, of the Rat's trine.
    expect(now.layers[0]).toMatchObject({ cycle: 'hour', label: 'Hour of the Monkey', aligned: true });
  });

  it('picks the best of the animal’s own days', () => {
    const plan = parseTiming(record('zodiac-goat'));
    const from = new Date(2026, 11, 27, 10);
    const best = mostAlignedDate(plan, from)!;
    const days = qualifyingDays(plan, from, 180);
    expect(days.map((d) => d.suggestion.date.getTime())).toContain(best.date.getTime());
    for (const d of days) expect(net(alignmentFor(plan, d.suggestion.date)!)).toBeLessThanOrEqual(net(best.alignment));
  });
});

describe('the heavens', () => {
  it('places the seven planets in the order of the Chaldean spheres, at their true longitudes', () => {
    const sky = skyPositions(new Date('2024-04-10T12:00:00Z'));
    expect(sky.map((p) => p.planet)).toEqual(['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn']);
    const by = Object.fromEntries(sky.map((p) => [p.planet, p]));
    // The Sun ~20° Aries; Mercury retrograde in Aries; Saturn in Pisces.
    expect(by.Sun.sign).toBe('Aries');
    expect(by.Sun.degree).toBeGreaterThan(19);
    expect(by.Sun.degree).toBeLessThan(22);
    expect([by.Mercury.sign, by.Mercury.retrograde]).toEqual(['Aries', true]);
    expect(by.Saturn.sign).toBe('Pisces');
    for (const p of sky) {
      expect(p.lon).toBeGreaterThanOrEqual(0);
      expect(p.lon).toBeLessThan(360);
      expect(p.degree).toBeCloseTo(p.lon % 30, 6);
    }
  });
});

describe('the practitioner’s own tara', () => {
  it('judges a date by the Moon’s nakshatra counted from the birth nakshatra', () => {
    const plan = parseTiming(record('love'));
    const at = new Date(2027, 2, 12, 21);
    const without = alignment(plan.planet!, at, plan.moon, vedicTerms(plan));
    expect(without.layers.some((l) => l.cycle === 'tara')).toBe(false);
    // Born under the nakshatra the Moon is in that night: Janma tara, which is mixed.
    const n = nakshatraAt(at).index;
    const janma = alignment(plan.planet!, at, plan.moon, vedicTerms(plan, null, { nakshatra: n }));
    expect(janma.layers.find((l) => l.cycle === 'tara')).toMatchObject({ aligned: null });
    expect(janma.layers.find((l) => l.cycle === 'tara')!.label).toMatch(/^Janma tara/);
    // Born the nakshatra before: the Moon is in the second, Sampat (wealth), which favours it.
    const sampat = alignment(plan.planet!, at, plan.moon, vedicTerms(plan, null, { nakshatra: (n + 26) % 27 }));
    expect(sampat.layers.find((l) => l.cycle === 'tara')).toMatchObject({ aligned: true });
    // Born two before: the third, Vipat (danger), which counts against it.
    const vipat = alignment(plan.planet!, at, plan.moon, vedicTerms(plan, null, { nakshatra: (n + 25) % 27 }));
    expect(vipat.layers.find((l) => l.cycle === 'tara')).toMatchObject({ aligned: false });
    expect(net(sampat) - net(vipat)).toBe(2);
  });
});

describe('the practitioner’s Chandra Bala', () => {
  it('counts the Moon’s sign from the birth Moon’s', () => {
    const at = new Date(2027, 2, 12, 21);
    const moon = rashiOf(siderealLongitude('Moon', at)).index;
    expect(chandraLayer(at, moon)).toMatchObject({ cycle: 'chandra', aligned: true }); // the 1st: strong
    expect(chandraLayer(at, (moon + 11) % 12)).toMatchObject({ aligned: null }); // the 2nd: weak
    expect(chandraLayer(at, (moon + 5) % 12)).toMatchObject({ aligned: false, label: expect.stringMatching(/Chandrashtama/) }); // the 8th
    const plan = parseTiming(record('love'));
    const both = alignment(plan.planet!, at, plan.moon, vedicTerms(plan, null, { nakshatra: 0, rashi: moon }));
    expect(both.layers.map((l) => l.cycle)).toEqual(expect.arrayContaining(['tara', 'chandra']));
  });
});
