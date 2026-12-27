import { SearchMoonPhase } from 'astronomy-engine';
import { eclipses } from '@/lib/almanac';
import {
  NAKSHATRAS,
  NAVAGRAHA,
  RASHIS,
  grahaPositions,
  karanaAt,
  moonNakshatra,
  naturesFor,
  nextMoonIn,
  nextSankranti,
  panchangOn,
  siderealLongitude,
  skyPlacesOf,
} from '@/lib/jyotish';
import { LUNAR_MONTHS, ayanamsa, lunarMonths } from '@/lib/panchang';

const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

describe('the nakshatras', () => {
  it('has twenty-seven, each ruled in turn by the nine grahas of the Vimshottari', () => {
    expect(NAKSHATRAS).toHaveLength(27);
    for (const { graha } of NAVAGRAHA) expect(NAKSHATRAS.filter((n) => n.lord === graha)).toHaveLength(3);
    expect(NAKSHATRAS[0].lord).toBe('Ketu');
    expect(NAKSHATRAS[26].name).toBe('Revati');
  });

  it('names each lunar month for the nakshatra its full moon falls in', () => {
    // Chaitra's full moon is in Chitra, Kartika's in the Pleiades (Krittika), and so on.
    const namesake: Record<string, string[]> = {
      Chaitra: ['chitra'], Vaishakha: ['vishakha'], Jyeshtha: ['jyeshtha'], Ashadha: ['purva-ashadha', 'uttara-ashadha'],
      Shravana: ['shravana'], Bhadrapada: ['purva-bhadrapada', 'uttara-bhadrapada'], Ashvin: ['ashwini'],
      Kartika: ['krittika'], Margashirsha: ['mrigashira'], Pausha: ['pushya'], Magha: ['magha'],
      Phalguna: ['purva-phalguni', 'uttara-phalguni'],
    };
    const months = lunarMonths(new Date(2025, 0, 1), new Date(2028, 0, 1)).filter((m) => !m.adhika);
    expect(months.length).toBeGreaterThan(30);
    for (const m of months) {
      const full = SearchMoonPhase(180, m.newMoon, 20)!.date;
      const at = moonNakshatra(full).nakshatra.index;
      const near = namesake[LUNAR_MONTHS[m.month]].map((id) => NAKSHATRAS.findIndex((n) => n.id === id));
      const off = Math.min(...near.map((i) => Math.min(Math.abs(at - i), 27 - Math.abs(at - i))));
      expect([LUNAR_MONTHS[m.month], off <= 2]).toEqual([LUNAR_MONTHS[m.month], true]);
    }
  });

  it('finds when the Moon next enters a nakshatra, a day or so long', () => {
    const from = new Date(2026, 0, 1);
    const rohini = NAKSHATRAS[3];
    // If the Moon is already there, the window runs from now; the next whole one comes a sidereal month on.
    const first = nextMoonIn(rohini, from);
    expect(first.start >= from).toBe(true);
    const { start, end } = nextMoonIn(rohini, first.end);
    const days = (start.getTime() - first.start.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(26);
    expect(days).toBeLessThan(28.5);
    expect(moonNakshatra(new Date(start.getTime() + 60_000)).nakshatra.name).toBe('Rohini');
    const hours = (end.getTime() - start.getTime()) / 3_600_000;
    expect(hours).toBeGreaterThan(19);
    expect(hours).toBeLessThan(29);
  });
});

describe('the sidereal zodiac', () => {
  it('runs about 24° behind the tropical, the ayanamsa growing with precession', () => {
    const a = ayanamsa(new Date(2026, 0, 1));
    expect(a).toBeGreaterThan(24.1);
    expect(a).toBeLessThan(24.3);
    expect(ayanamsa(new Date(2098, 0, 1)) - a).toBeCloseTo(1.0, 0);
  });

  it('has the Sun enter sidereal Mesha in mid-April (Mesha Sankranti)', () => {
    const s = nextSankranti(new Date(2026, 3, 1));
    expect(s.rashi.name).toBe('Mesha');
    expect(s.time.getMonth()).toBe(3);
    expect(s.time.getDate()).toBeGreaterThanOrEqual(13);
    expect(s.time.getDate()).toBeLessThanOrEqual(15);
  });

  it('debilitates each planet opposite its exaltation', () => {
    for (const g of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
      const ex = RASHIS.find((r) => r.exalted === g)!;
      const deb = RASHIS.find((r) => r.debilitated === g)!;
      expect((ex.index + 6) % 12).toBe(deb.index);
    }
  });

  it('keeps Rahu and Ketu opposite, moving backwards, with every eclipse near them', () => {
    const now = new Date(2026, 5, 1);
    const pos = grahaPositions(now);
    const rahu = pos.find((p) => p.graha === 'Rahu')!;
    const ketu = pos.find((p) => p.graha === 'Ketu')!;
    expect(Math.round(Math.abs(rahu.lon - ketu.lon))).toBe(180);
    expect(rahu.retrograde && ketu.retrograde).toBe(true);
    const later = siderealLongitude('Rahu', new Date(2026, 6, 1));
    expect(((rahu.lon - later + 360) % 360) > 0 && ((rahu.lon - later + 360) % 360) < 3).toBe(true);
    for (const e of eclipses(new Date(2024, 0, 1), new Date(2028, 0, 1))) {
      const sun = siderealLongitude('Sun', e.time);
      const node = siderealLongitude('Rahu', e.time);
      const d = Math.abs(((sun - node + 540) % 360) - 180);
      // Within the eclipse limit of a node: Rahu (d near 180) or Ketu (d near 0).
      expect(Math.min(d, 180 - d)).toBeLessThan(18);
    }
  });
});

describe('the daily Panchang', () => {
  it('puts Rahu Kalam, Yamaganda and Gulika in their eighths of the day', () => {
    // Without a place, the day runs 6 am to 6 pm: eighths of an hour and a half.
    const monday = panchangOn(new Date(2026, 0, 5));
    expect(monday.vara).toEqual({ name: 'Somavara', lord: 'Moon' });
    expect([hm(monday.rahuKalam.start), hm(monday.rahuKalam.end)]).toEqual(['7:30', '9:00']);
    expect([hm(monday.yamaganda.start), hm(monday.gulika.start)]).toEqual(['10:30', '13:30']);
    const sunday = panchangOn(new Date(2026, 0, 4));
    expect(hm(sunday.rahuKalam.start)).toBe('16:30');
    const wednesday = panchangOn(new Date(2026, 0, 7));
    expect(hm(wednesday.rahuKalam.start)).toBe('12:00');
    expect([hm(monday.abhijit.start), hm(monday.abhijit.end)]).toEqual(['11:36', '12:24']);
    expect([hm(monday.brahmaMuhurta.start), hm(monday.brahmaMuhurta.end)]).toEqual(['4:24', '5:12']);
  });

  it('reads the five limbs at sunrise, each ending after it', () => {
    const p = panchangOn(new Date(2026, 2, 3));
    for (const limb of [p.tithi, p.nakshatra, p.yoga, p.karana]) {
      expect(limb.ends > p.sunrise).toBe(true);
      expect(limb.ends.getTime() - p.sunrise.getTime()).toBeLessThan(2 * 86_400_000);
    }
    // The first half of the waxing moon's first day is the karana Kimstughna.
    const nm = SearchMoonPhase(0, new Date(2026, 0, 1), 30)!.date;
    expect(karanaAt(new Date(nm.getTime() + 60_000)).name).toBe('Kimstughna');
    expect(karanaAt(new Date(nm.getTime() + 15 * 3_600_000)).name).toBe('Bava');
  });
});

describe('what suits a working', () => {
  it('matches the nature of a nakshatra to the kind of work', () => {
    expect(naturesFor('love Love & Romance romance attraction')).toContain('soft');
    expect(naturesFor('banishing Banishing remove')).toContain('sharp');
    expect(naturesFor('travel Travel & Journeys')).toContain('movable');
    expect(naturesFor('abundance prosperity')).toContain('fixed');
    expect(naturesFor('healing health')).toContain('swift');
    expect(naturesFor('xyz')).toEqual(['mixed']);
  });

  it('places the grahas and gods in the sidereal sky for the Library', () => {
    const shani = skyPlacesOf('shani', 'Shani').map((p) => `${p.label} ${p.role}`);
    expect(shani).toContain('Makara (Capricorn) its own sign');
    expect(shani).toContain('Tula (Libra) exalted');
    expect(shani).toContain('Anuradha lord of the nakshatra');
    expect(skyPlacesOf('budha', 'Budha').map((p) => p.role)).toContain('its own sign and exalted');
    expect(skyPlacesOf('vishnu', 'Vishnu').map((p) => p.label)).toEqual(['Shravana']);
    expect(skyPlacesOf('ogun', 'Ogun')).toEqual([]);
  });
});
