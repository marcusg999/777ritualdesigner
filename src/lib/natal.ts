/**
 * What a practitioner's birth chart adds to a working: the grahas to work
 * through (the lord of the house the matter belongs to, the graha of the
 * deity invoked, the planet of the working), how each stood at birth and so
 * whether to call on it or strengthen it first, the period now running, the
 * birth star's deity, and the steps all of this adds to the ritual.
 */
import type { Correspondence, RitualStep } from './types';
import type { BirthData } from './birthchart';
import navagrahaData from '@/data/correspondences_navagraha.json';
import { GRAHA_OF_DEITY, grahaInfo, type Graha, type Nakshatra, type Rashi } from './jyotish';
import { bhavaOfIntent, birthChart, dashaAt, lordOfHouse, rashiOfHouse, type Bhava, type BirthChart, type ChartGraha, type Period } from './birthchart';
import { cyclePlanet, parseTiming } from './timing';

/** A graha's remedies in common Navagraha practice: its day, colour, grain, gem, metal, flower and bija mantra. */
export interface Remedies {
  day: string;
  color: string;
  grain?: string;
  stone?: string;
  metal?: string;
  flower?: string;
  mantra?: string;
}

const RECORDS = navagrahaData as Array<Partial<Correspondence> & { entityId: string }>;

export function remediesOf(g: Graha): Remedies {
  const r = RECORDS.find((x) => x.entityId === grahaInfo(g).entityId)!;
  const grain = r.offerings?.find((o) => /grain/i.test(o));
  return {
    day: r.day ?? '',
    color: r.colors?.[0] ?? '',
    grain: grain?.split(',')[0].trim(),
    stone: r.stones?.[0],
    metal: r.metals?.[0],
    flower: r.flowers?.[0],
    mantra: r.tools?.find((t) => t.startsWith('Bija mantra:'))?.replace('Bija mantra:', '').trim(),
  };
}

export type Role = 'house' | 'deity' | 'planet';
export type Standing = 'strong' | 'weak' | 'steady';

export interface FocusGraha {
  graha: Graha;
  /** Why it matters to this working: lord of the matter's house, graha of the deity, planet of the working. */
  roles: Role[];
  natal: ChartGraha;
  /** Strong: exalted or in its own sign. Weak: debilitated, or in a hidden house (6th, 8th, 12th). */
  standing: Standing;
  why: string;
  remedies: Remedies;
}

export interface NatalWorking {
  bhava?: Bhava;
  /** The sign on the matter's house. */
  houseSign?: Rashi;
  /** The grahas standing in that house at birth. */
  occupants: ChartGraha[];
  focus: FocusGraha[];
  dasha?: { maha: Period; antar: Period; /** How the running period touches this matter, if it does. */ touches?: string };
  birthStar: Nakshatra;
  /** A modern planet the working names, worked through its traditional ruler (Uranus through Saturn…). */
  planetVia?: string;
  /** The lord of the 1st house, the chart's own ruler; only when the birth time, and so the rising sign, is known. */
  ruler?: ChartGraha;
  steps: RitualStep[];
}

const ORD = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const HIDDEN = [6, 8, 12];
const ANGLES_AND_TRINES = [1, 4, 5, 7, 9, 10];
const name = (g: Graha) => grahaInfo(g).sanskrit;

function standingOf(g: ChartGraha): { standing: Standing; why: string } {
  if (g.dignity === 'exalted' || g.dignity === 'own sign') {
    return { standing: 'strong', why: `${g.dignity === 'exalted' ? 'exalted' : 'in its own sign'} in ${g.rashi.name}` };
  }
  if (g.dignity === 'debilitated') return { standing: 'weak', why: `debilitated in ${g.rashi.name}` };
  if (HIDDEN.includes(g.house)) return { standing: 'weak', why: `in ${g.rashi.name}, in your ${ORD(g.house)} house, one of the hidden houses` };
  const placed = ANGLES_AND_TRINES.includes(g.house) ? ', a house of strength' : '';
  return { standing: 'steady', why: `in ${g.rashi.name}, your ${ORD(g.house)} house${placed}` };
}

/** The birth chart's part in a working, from its correspondences (and the intent they came from). */
export function natalWorking(chart: BirthChart, c: Correspondence, now: Date): NatalWorking {
  const plan = parseTiming(c);
  const bhava = c.intentId ? bhavaOfIntent(c.intentId) : undefined;
  const houseSign = bhava ? rashiOfHouse(chart.first, bhava.n) : undefined;
  const at = (g: Graha) => chart.grahas.find((x) => x.graha === g)!;

  // The grahas the working runs through, most particular first.
  const roles = new Map<Graha, Role[]>();
  const add = (g: Graha | undefined, role: Role) => {
    if (!g) return;
    roles.set(g, [...(roles.get(g) ?? []), role]);
  };
  if (bhava) add(lordOfHouse(chart, bhava.n), 'house');
  if (plan.hinduDeity) add(GRAHA_OF_DEITY[plan.hinduDeity], 'deity');
  const planet = cyclePlanet(c.planet ?? plan.planet);
  if (planet) add(planet.planet as Graha, 'planet');
  const focus: FocusGraha[] = [...roles].map(([graha, r]) => {
    const natal = at(graha);
    return { graha, roles: r, natal, ...standingOf(natal), remedies: remediesOf(graha) };
  });

  const occupants = bhava ? chart.grahas.filter((g) => g.house === bhava.n) : [];

  const running = dashaAt(chart.moon.lon, chart.moment, now);
  let dasha: NatalWorking['dasha'];
  if (running) {
    const touches = [running.maha.lord, running.antar.lord]
      .map((lord) => {
        if (roles.has(lord)) return `${name(lord)}, whose period is running, is a graha of this working`;
        if (bhava && at(lord).house === bhava.n) return `${name(lord)}, whose period is running, stands in your ${ORD(bhava.n)} house`;
        return undefined;
      })
      .find(Boolean);
    dasha = { ...running, touches };
  }

  const ruler = chart.lagna ? at(lordOfHouse(chart, 1)) : undefined;
  const working: NatalWorking = {
    bhava,
    houseSign,
    occupants,
    focus,
    dasha,
    birthStar: chart.moon.nakshatra,
    planetVia: planet?.via,
    ruler,
    steps: [],
  };
  working.steps = natalSteps(working);
  return working;
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The graha the working calls on: the one the deity is, else the planet of the
 * working (its karaka, the natural significator), else the lord of the matter's house.
 */
export function keyGraha(w: NatalWorking): FocusGraha | undefined {
  return (['deity', 'planet', 'house'] as Role[]).map((r) => w.focus.find((f) => f.roles.includes(r))).find(Boolean);
}

/** The steps the chart adds to the ritual outline. */
export function natalSteps(w: NatalWorking): RitualStep[] {
  const steps: RitualStep[] = [];
  const key = keyGraha(w);
  const weak = w.focus.filter((f) => f.standing === 'weak');

  const prep: string[] = weak.map(
    (f) =>
      `${name(f.graha)} is ${f.why} at your birth: strengthen it in the days before, on its day (${f.remedies.day}) — light a ghee lamp, chant its mantra 108 times${f.remedies.grain ? `, and give ${f.remedies.grain.toLowerCase()} in charity` : ''}.`
  );
  if (key && key.standing !== 'weak') {
    prep.push(
      `Begin on ${key.remedies.day}, the day of ${name(key.graha)}${key.standing === 'strong' ? ', strong in your chart and a ready ally' : ''}, with the Moon in a good tara and sign for you.`
    );
  }
  if (prep.length > 0) {
    steps.push({
      phase: 'Timing & Preparation',
      action: prep.join(' '),
      notes: weak.length > 0 ? 'Propitiation (shanti) of a weak graha before a work that depends on it, as Navagraha practice advises.' : undefined,
    });
  }

  if (key) {
    const r = key.remedies;
    const things = [r.color && `${r.color} cloth`, r.flower?.toLowerCase(), r.metal && `a piece of ${r.metal.toLowerCase()}`].filter(Boolean) as string[];
    steps.push({
      phase: 'Sacred Space Setup',
      action: `Set ${list(things)} on the altar for ${name(key.graha)}${r.stone ? `; its gem is ${r.stone.split(' (')[0].toLowerCase()}, kept on the altar rather than worn unless a jyotishi advises it` : ''}.`,
    });
  }

  // Whom to salute before the intention: the birth star's deity, the lord of the running period, the lord of the matter's house.
  const salute = [`${w.birthStar.deity.split(',')[0]}, deity of your birth star ${w.birthStar.name}`];
  const periodLord = w.dasha?.maha.lord;
  if (periodLord && periodLord !== key?.graha) salute.push(`${name(periodLord)}, lord of the period you are passing through`);
  const houseLord = w.focus.find((f) => f.roles.includes('house'));
  if (houseLord && w.bhava && houseLord !== key && houseLord.graha !== periodLord) {
    salute.push(`${name(houseLord.graha)}, lord of your ${ORD(w.bhava.n)} house`);
  }
  const keyAlso = key && periodLord === key.graha ? `, who is also lord of the period you are passing through` : '';
  steps.push({
    phase: 'Focus Statement / Intention Setting',
    action: `Before stating the intention, salute ${salute.length < 2 ? salute[0] : `${salute.slice(0, -1).join('; ')}; and ${salute[salute.length - 1]}`}.${key ? ` Then call on ${name(key.graha)}${keyAlso}${key.remedies.mantra ? `: “${key.remedies.mantra}”` : '.'}` : ''}`,
    notes: key?.remedies.mantra ? 'Traditionally 108 repetitions on a mala; 9, 27 or 54 also serve.' : undefined,
  });

  if (key?.remedies.grain) {
    steps.push({
      phase: 'Closing & Gratitude',
      action: `In thanks, give ${key.remedies.grain.toLowerCase()} — ${name(key.graha)}’s grain — as food or charity on its next ${key.remedies.day}.`,
    });
  }
  return steps;
}

/**
 * Whether a working is fitted to the birth chart. Lucumí workings are not:
 * Jyotish is not part of that tradition, as the Timing card already says.
 */
export const fitsChart = (c: Correspondence) => !c.eleke;

/** The chart's steps for a working, straight from saved birth data. */
export const natalStepsFor = (birth: BirthData, c: Correspondence, now: Date): RitualStep[] =>
  fitsChart(c) ? natalWorking(birthChart(birth), c, now).steps.map((s) => ({ ...s, personal: true })) : [];

export { getBirthSnapshot, subscribeBirth } from './birth';

/** Weaves the chart's steps into an outline, each after the last step of its phase. */
export function weaveSteps(base: RitualStep[], personal: RitualStep[]): RitualStep[] {
  const out = [...base];
  for (const step of personal) {
    let at = -1;
    out.forEach((s, i) => {
      if (s.phase === step.phase) at = i;
    });
    if (at === -1 && step.phase !== 'Timing & Preparation') at = out.length - 2;
    out.splice(at + 1, 0, step);
  }
  return out;
}
