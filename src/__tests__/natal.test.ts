import { buildRitual } from '@/lib/ritual';
import { birthChart, type BirthData } from '@/lib/birthchart';
import { natalStepsFor, natalWorking, weaveSteps } from '@/lib/natal';

const kc: BirthData = { date: '1985-03-21', time: '14:15', lat: 39.1, lon: -94.58, tz: 'America/Chicago', place: 'Kansas City, Missouri' };
const chart = birthChart(kc); // Karka rising; Shukra exalted in Meena (9th); Guru debilitated in Makara (7th)
const now = new Date(2026, 11, 27, 12);
const ritual = (q: string) => buildRitual(q, { includePopCulture: false, reflection: false });

describe('the birth chart in a working', () => {
  it('finds the house of the matter, its lord and the planet of the working', () => {
    const w = natalWorking(chart, ritual('love').correspondences, now);
    expect(w.bhava?.n).toBe(7);
    expect(w.houseSign?.name).toBe('Makara');
    expect(w.occupants.map((g) => g.graha)).toEqual(['Jupiter']);
    // Shani rules the 7th from Karka; Shukra is the planet of love, exalted at this birth.
    expect(w.focus.map((f) => [f.graha, f.roles, f.standing])).toEqual([
      ['Saturn', ['house'], 'steady'],
      ['Venus', ['planet'], 'strong'],
    ]);
    expect(w.focus[1].remedies).toMatchObject({ day: 'Friday', color: 'white', mantra: expect.stringMatching(/^Om Draam/) });
    // The period now running is Shukra's, and Shukra is a graha of this working.
    expect(w.dasha?.maha.lord).toBe('Venus');
    expect(w.dasha?.touches).toMatch(/^Shukra/);
    expect(w.birthStar.name).toBe('Uttara Bhadrapada');
    expect(w.ruler?.graha).toBe('Moon');
  });

  it('asks for a weak graha to be strengthened first', () => {
    // Wisdom is a 9th-house matter: Meena, ruled by Guru, debilitated at this birth.
    const w = natalWorking(chart, ritual('wisdom').correspondences, now);
    expect(w.bhava?.n).toBe(9);
    const guru = w.focus.find((f) => f.graha === 'Jupiter')!;
    expect(guru.standing).toBe('weak');
    expect(w.steps[0]).toMatchObject({ phase: 'Timing & Preparation' });
    expect(w.steps[0].action).toMatch(/^Guru is debilitated in Makara.*Thursday.*chickpeas/);
  });

  it('weaves its steps into the outline, each after its phase', () => {
    const r = ritual('love');
    const steps = natalStepsFor(kc, r.correspondences, now);
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.every((s) => s.personal)).toBe(true);
    const woven = weaveSteps(r.ritualOutline, steps);
    expect(woven).toHaveLength(r.ritualOutline.length + steps.length);
    expect(woven[0].personal).toBeFalsy();
    for (let i = 1; i < woven.length; i++) {
      if (woven[i].personal) expect(woven[i - 1].phase).toBe(woven[i].phase);
    }
  });

  it('leaves Lucumí workings to their own tradition', () => {
    const r = ritual('Oshun');
    expect(r.correspondences.eleke).toBeTruthy();
    expect(natalStepsFor(kc, r.correspondences, now)).toEqual([]);
  });
});
