import { monthAlmanac } from '@/lib/almanac';
import { HOLIDAYS, easter, holidaysIn, orthodoxEaster } from '@/lib/holidays';
import { matchQuery } from '@/lib/matcher';
import intentsData from '@/data/intents.json';
import entitiesData from '@/data/entities.json';
import type { Entity, Intent } from '@/lib/types';

const ymd = (d?: Date) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
const on = (name: string, year: number) => ymd(HOLIDAYS.find((h) => h.name === name)!.on(year));

describe('the moveable feasts', () => {
  it('reckons Easter, Western and Orthodox', () => {
    expect([2024, 2025, 2026, 2027].map((y) => ymd(easter(y)))).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28']);
    expect([2024, 2025, 2026, 2027].map((y) => ymd(orthodoxEaster(y)))).toEqual(['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02']);
  });

  it('hangs Lent, Pentecost and Maslenitsa on Easter', () => {
    expect(on('Shrove Tuesday · Mardi Gras', 2026)).toBe('2026-02-17');
    expect(on('Ash Wednesday', 2026)).toBe('2026-02-18');
    expect(on('Pentecost · Whitsun', 2026)).toBe('2026-05-24');
    expect(on('Maslenitsa', 2025)).toBe('2025-02-24');
  });
});

describe('the calendars of the North and of Brazil', () => {
  it('keeps the Icelandic months and Swedish Midsummer on their weekdays', () => {
    expect(on('Þorrablót', 2025)).toBe('2025-01-24');
    expect(on('Konudagur · Góublót', 2025)).toBe('2025-02-23');
    expect(on('Sumardagurinn fyrsti', 2025)).toBe('2025-04-24');
    expect(on('Midsommar', 2026)).toBe('2026-06-19');
    expect(on('Vetrnætur · Winter Nights', 2025)).toBe('2025-10-25');
  });

  it('washes the Bonfim steps on the Thursday before the second Sunday after Epiphany', () => {
    expect([2024, 2025, 2026].map((y) => on('Lavagem do Bonfim', y))).toEqual(['2024-01-11', '2025-01-16', '2026-01-15']);
  });
});

describe('the lunar festivals', () => {
  it('begins the Athenian year at the first noumenia after the summer solstice', () => {
    // New moon 25 June 2025 → noumenia 26 June; 12 and 28 Hekatombaion follow.
    expect(on('Kronia', 2025)).toBe('2025-07-07');
    expect(on('Panathenaia', 2025)).toBe('2025-07-23');
  });

  it('counts the spring months back from the next year, past any intercalary month', () => {
    // Five new moons before 14 July 2026 is 17 February; 11 Anthesterion is the 28th.
    expect(on('Anthesteria', 2026)).toBe('2026-02-28');
  });

  it('begins Akitu at the first crescent after the spring equinox', () => {
    expect(on('Akitu', 2025)).toBe('2025-03-30');
  });
});

describe('the Almanac', () => {
  it('lists each holiday once, in the month it begins', () => {
    const dec = holidaysIn(2026, 11).map((o) => o.holiday.name);
    expect(dec).toEqual(expect.arrayContaining(['Saturnalia', 'Christmas', 'Kwanzaa', 'Réveillon de Iemanjá']));
    expect(new Set(dec).size).toBe(dec.length);
    const nov = monthAlmanac(2026, 10);
    const first = nov[0].events.filter((e) => e.kind === 'holy-day').map((e) => e.title);
    expect(first).toEqual(expect.arrayContaining(['All Saints’ Day', 'Día de los Muertos', 'Fèt Gede']));
    const saturnalia = monthAlmanac(2026, 11)[16].events.find((e) => e.title === 'Saturnalia')!;
    expect(saturnalia.detail).toMatch(/^Roman · .*, through 23 December$/);
  });

  it('opens a ritual that exists for every holiday', () => {
    for (const h of HOLIDAYS) {
      const match = matchQuery(h.query!, intentsData as Intent[], entitiesData as Entity[], true);
      expect([h.name, match.intent?.id ?? match.entities[0]?.id]).toEqual([h.name, expect.any(String)]);
    }
  });
});
