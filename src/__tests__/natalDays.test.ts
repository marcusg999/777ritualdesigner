import { birthChart } from '@/lib/birthchart';
import { nakshatraAt, rashiOf, siderealLongitude } from '@/lib/jyotish';
import { sunriseOn } from '@/lib/panchang';
import { GOCHARA_GOOD, gochara, personalDays, shaniTransit, verdictOf } from '@/lib/natalDays';

// Karka rising; Moon in Meena, in Uttara Bhadrapada; Sun in Meena.
const chart = birthChart({ date: '1985-03-21', time: '14:15', lat: 39.1, lon: -94.58, tz: 'America/Chicago' });
const month = (y: number, m: number) => Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1));

describe('the Almanac read for one person', () => {
  it('judges each day by Tara Bala and Chandra Bala at sunrise', () => {
    const days = month(2027, 0);
    const read = personalDays(chart, days);
    read.forEach((r, i) => {
      const sunrise = sunriseOn(days[i]);
      expect(r.tara.n).toBe(((nakshatraAt(sunrise).index - chart.moon.nakshatra.index + 27) % 27) % 9 + 1);
      expect(r.chandra.house).toBe(((rashiOf(siderealLongitude('Moon', sunrise)).index - chart.moon.rashi.index + 12) % 12) + 1);
      expect(r.verdict).toBe(verdictOf(r.tara, r.chandra));
    });
    expect(new Set(read.map((r) => r.verdict))).toEqual(new Set(['good', 'poor', 'mixed']));
    // Chandrashtama is always poor, whatever the tara.
    expect(verdictOf({ n: 2, name: 'Sampat', meaning: '', good: true }, { house: 8, good: false })).toBe('poor');
  });

  it('marks the birth-star days, the start of a sub-period and the birthdays', () => {
    const jan = personalDays(chart, month(2027, 0));
    const star = jan.flatMap((r, i) => r.events.filter((e) => e.kind === 'birth-star').map(() => i + 1));
    expect(star.length).toBeGreaterThanOrEqual(1);
    // Shukra–Rahu runs until 25 January 2027; Shukra–Guru follows.
    expect(jan[24].events.find((e) => e.kind === 'period')?.title).toBe('Shukra–Guru begins');

    const days = [...month(2027, 2), ...month(2027, 3)];
    const read = personalDays(chart, days);
    const titles = (kind: string) => read.flatMap((r, i) => (r.events.some((e) => e.kind === kind) ? [days[i]] : []));
    expect(titles('birthday').map((d) => d.toDateString())).toEqual([new Date(2027, 2, 21).toDateString()]);
    const vedic = titles('vedic-birthday');
    expect(vedic).toHaveLength(1);
    expect(rashiOf(siderealLongitude('Sun', sunriseOn(vedic[0]))).name).toBe('Meena');
    expect(nakshatraAt(sunriseOn(vedic[0])).name).toBe('Uttara Bhadrapada');
  });

  it('counts the transits from the birth Moon', () => {
    const t = gochara(chart, new Date(2026, 11, 27, 12));
    expect(t).toHaveLength(9);
    for (const x of t) expect(x.good).toBe(GOCHARA_GOOD[x.graha].includes(x.house));
    // Shani is in Meena through 2026, over this birth Moon: the peak of Sade Sati.
    expect(t.find((x) => x.graha === 'Saturn')!.house).toBe(1);
    expect(shaniTransit(t)).toMatch(/^Sade Sati, its peak/);
  });
});
