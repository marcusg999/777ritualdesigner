import { SearchAltitude, Body, Observer } from 'astronomy-engine';
import {
  antardashas,
  ascendant,
  birthChart,
  chandraBala,
  dashaAt,
  houseFrom,
  mahadashas,
  navamsaOf,
  taraOf,
  tzOffsetMinutes,
  zonedTime,
} from '@/lib/birthchart';
import { RASHIS, siderealLongitude } from '@/lib/jyotish';

const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('the moment of birth', () => {
  it('reads a local time in the zone of the birthplace, with its daylight saving', () => {
    expect(zonedTime('1990-07-04', '06:30', 'Asia/Kolkata').toISOString()).toBe('1990-07-04T01:00:00.000Z');
    expect(zonedTime('2000-01-15', '12:00', 'America/New_York').toISOString()).toBe('2000-01-15T17:00:00.000Z');
    expect(zonedTime('2000-07-15', '12:00', 'America/New_York').toISOString()).toBe('2000-07-15T16:00:00.000Z');
    expect(tzOffsetMinutes(new Date('2026-01-01T00:00Z'), 'Asia/Kathmandu')).toBe(345);
  });
});

describe('the rising sign', () => {
  // When the Sun's centre is on the eastern horizon it rises with the ascendant; on the western, it is opposite.
  it('rises with the Sun at sunrise and sets opposite it', () => {
    for (const [lat, lon] of [[28.61, 77.21], [40.71, -74.0], [-33.87, 151.21], [6.52, 3.38], [51.5, -0.13]]) {
      const obs = new Observer(lat, lon, 0);
      for (const day of ['2026-03-01', '2026-06-21', '2026-09-10', '2026-12-21']) {
        const from = new Date(`${day}T00:00:00Z`);
        const rise = SearchAltitude(Body.Sun, obs, +1, from, 2, 0)!.date;
        const set = SearchAltitude(Body.Sun, obs, -1, from, 2, 0)!.date;
        expect(gap(ascendant(rise, lat, lon), siderealLongitude('Sun', rise))).toBeLessThan(0.3);
        expect(gap(ascendant(set, lat, lon), siderealLongitude('Sun', set) + 180)).toBeLessThan(0.3);
      }
    }
  });

  it('turns through all twelve signs in a day', () => {
    const seen = new Set<number>();
    for (let h = 0; h < 24; h += 0.5) {
      seen.add(Math.floor(ascendant(new Date(Date.UTC(2026, 0, 1) + h * 3_600_000), 28.61, 77.21) / 30));
    }
    expect(seen.size).toBe(12);
  });
});

describe('the chart', () => {
  it('puts the lagna’s sign in the first house and each graha in its whole-sign house', () => {
    const c = birthChart({ date: '1990-07-04', time: '06:30', lat: 28.61, lon: 77.21, tz: 'Asia/Kolkata' });
    expect(c.lagna).toBeDefined();
    expect(c.first.id).toBe(c.lagna!.rashi.id);
    // Born just after sunrise: the Sun stands in the first house or the twelfth.
    expect([1, 12]).toContain(c.grahas.find((g) => g.graha === 'Sun')!.house);
    for (const g of c.grahas) expect(g.house).toBe(houseFrom(c.first, g.rashi));
  });

  it('without a birth time reads the chart from the Moon', () => {
    const c = birthChart({ date: '1990-07-04', time: null, lat: 28.61, lon: 77.21, tz: 'Asia/Kolkata' });
    expect(c.lagna).toBeUndefined();
    expect(c.first.id).toBe(c.moon.rashi.id);
    expect(c.moon.house).toBe(1);
  });

  it('gives the Navamsa: Aries’ first ninth is Aries, Taurus’ first is Capricorn', () => {
    expect(navamsaOf(1).id).toBe(RASHIS[0].id);
    expect(navamsaOf(31).id).toBe(RASHIS[9].id);
    expect(navamsaOf(61).id).toBe(RASHIS[6].id);
    expect(navamsaOf(91).id).toBe(RASHIS[3].id);
    expect(navamsaOf(359).id).toBe(RASHIS[11].id);
  });
});

describe('Vimshottari dasha', () => {
  const birth = new Date('1990-07-04T01:00:00Z');
  it('begins with the lord of the birth nakshatra, part-spent', () => {
    // The Moon at 0° Ashwini: a full seven years of Ketu still to run.
    const full = mahadashas(0, birth);
    expect(full[0].lord).toBe('Ketu');
    expect(full[0].start.getTime()).toBe(birth.getTime());
    // Halfway through Rohini: five of the Moon's ten years remain.
    const half = mahadashas(40 + 20 / 3, birth);
    expect(half[0].lord).toBe('Moon');
    expect((half[0].end.getTime() - birth.getTime()) / (365.25 * 86_400_000)).toBeCloseTo(5, 5);
    expect(half.map((p) => p.lord)).toEqual(['Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury', 'Ketu', 'Venus', 'Sun']);
  });

  it('runs 120 years without a gap, and its sub-periods fill each period', () => {
    const ps = mahadashas(123.4, birth);
    for (let i = 1; i < 9; i++) expect(ps[i].start.getTime()).toBe(ps[i - 1].end.getTime());
    expect((ps[8].end.getTime() - ps[0].start.getTime()) / (365.25 * 86_400_000)).toBeCloseTo(120, 6);
    const subs = antardashas(ps[3]);
    expect(subs[0].lord).toBe(ps[3].lord);
    expect(subs[0].start.getTime()).toBe(ps[3].start.getTime());
    expect(Math.abs(subs[8].end.getTime() - ps[3].end.getTime())).toBeLessThan(5);
    const now = new Date('2026-12-27T12:00:00Z');
    const d = dashaAt(123.4, birth, now)!;
    expect(d.maha.start <= now && now < d.maha.end).toBe(true);
    expect(d.antar.start <= now && now < d.antar.end).toBe(true);
  });
});

describe('Tara Bala and Chandra Bala', () => {
  it('counts the nine taras from the birth nakshatra', () => {
    expect(taraOf(0, 0).name).toBe('Janma');
    expect(taraOf(0, 1).name).toBe('Sampat');
    expect(taraOf(0, 6).name).toBe('Naidhana');
    expect(taraOf(0, 9).name).toBe('Janma');
    expect(taraOf(20, 2).name).toBe('Janma'); // the tenth from Purva Ashadha, round the circle: Janma again
    expect(taraOf(20, 6).name).toBe('Pratyari');
    expect(taraOf(5, 4).name).toBe('Parama Mitra');
  });

  it('finds the Moon strong in the 1st, 3rd, 6th, 7th, 10th and 11th from the birth Moon', () => {
    expect(chandraBala(0, 0)).toEqual({ house: 1, good: true });
    expect(chandraBala(0, 1)).toEqual({ house: 2, good: false });
    expect(chandraBala(11, 4)).toEqual({ house: 6, good: true });
    expect(chandraBala(3, 2)).toEqual({ house: 12, good: false });
  });
});
