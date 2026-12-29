import { birthChart } from '@/lib/birthchart';
import { NAKSHATRAS, RASHIS } from '@/lib/jyotish';
import { GANA_OF, NAKSHATRA_NATURE, RASHI_NATURE, natureOf } from '@/lib/nature';

describe('the personality in the chart', () => {
  it('has a portrait for every sign and nakshatra, and a gana for every nakshatra', () => {
    for (const r of RASHIS) expect(RASHI_NATURE[r.id]).toBeDefined();
    for (const n of NAKSHATRAS) {
      expect(NAKSHATRA_NATURE[n.id]).toBeTruthy();
      expect(GANA_OF[n.id]).toBeTruthy();
    }
    // Nine of each gana.
    const counts = Object.values(GANA_OF).reduce<Record<string, number>>((m, g) => ({ ...m, [g]: (m[g] ?? 0) + 1 }), {});
    expect(counts).toEqual({ deva: 9, manushya: 9, rakshasa: 9 });
  });

  it('reads the Kansas City sample', () => {
    // Karka rising; Moon in Meena, in Uttara Bhadrapada; the lagna lord, Chandra, in the 9th.
    const n = natureOf(birthChart({ date: '1985-03-21', time: '14:15', lat: 39.1, lon: -94.58, tz: 'America/Chicago' }));
    expect(n.lagna?.rashi.name).toBe('Karka');
    expect(n.moon.rashi.name).toBe('Meena');
    expect(n.star.name).toBe('Uttara Bhadrapada');
    expect(n.star.gana.name).toMatch(/^Manushya/);
    expect(n.ruler).toMatchObject({ graha: 'Moon', house: 9 });
    expect(n.element.length).toBeGreaterThan(0);
  });

  it('leaves out the rising sign without a birth time', () => {
    const n = natureOf(birthChart({ date: '1985-03-21', time: null, lat: 39.1, lon: -94.58, tz: 'America/Chicago' }));
    expect(n.lagna).toBeUndefined();
    expect(n.ruler).toBeUndefined();
    // Houses counted from the Moon: no reading of the first house as the self.
    expect(n.firstHouse).toEqual([]);
  });
});
