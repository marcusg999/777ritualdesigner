/**
 * Natural cycles and their planetary rulers: the planetary hour (the daily
 * cycle), the planetary day (the weekly), the Moon's sign and phase (the
 * lunar month) and the Sun's sign (the solar month) — and the condition of
 * the working's own planet. A working is most in alignment when these cycles
 * are ruled by its planet and the planet itself is strong.
 *
 * Rulers are the traditional ones: the Chaldean order for hours and days,
 * Ptolemy's sign rulers and exaltations for the signs.
 */
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, SunPosition } from 'astronomy-engine';
import {
  DAY_RULER,
  SIGNS,
  WEEKDAYS,
  addDays,
  evaluationTime,
  moonInfo,
  moonMatches,
  planetaryHours,
  qualifyingDays,
  voidsOn,
  type DateSuggestion,
  type MoonPreference,
  type Planet,
  type PlanetaryHour,
  type TimingPlan,
} from './timing';

export const SIGN_RULER: Record<string, Planet> = {
  Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon', Leo: 'Sun', Virgo: 'Mercury',
  Libra: 'Venus', Scorpio: 'Mars', Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Saturn', Pisces: 'Jupiter',
};
const DOMICILE: Record<Planet, string[]> = {
  Sun: ['Leo'], Moon: ['Cancer'], Mercury: ['Gemini', 'Virgo'], Venus: ['Taurus', 'Libra'],
  Mars: ['Aries', 'Scorpio'], Jupiter: ['Sagittarius', 'Pisces'], Saturn: ['Capricorn', 'Aquarius'],
};
const EXALTATION: Record<Planet, string> = {
  Sun: 'Aries', Moon: 'Taurus', Mercury: 'Virgo', Venus: 'Pisces', Mars: 'Capricorn', Jupiter: 'Cancer', Saturn: 'Libra',
};
/** The planet exalted in each sign, where one is. */
const EXALTED_IN: Record<string, Planet> = Object.fromEntries(
  (Object.entries(EXALTATION) as Array<[Planet, string]>).map(([p, s]) => [s, p])
);
const opposite = (sign: string) => SIGNS[(SIGNS.indexOf(sign) + 6) % 12];

export type Dignity = 'domicile' | 'exaltation' | 'detriment' | 'fall' | 'peregrine';

/** How strong a planet is in a sign: its own sign or exaltation, their opposites, or neither. */
export function dignity(planet: Planet, sign: string): Dignity {
  if (DOMICILE[planet].includes(sign)) return 'domicile';
  if (EXALTATION[planet] === sign) return 'exaltation';
  if (DOMICILE[planet].some((s) => opposite(s) === sign)) return 'detriment';
  if (opposite(EXALTATION[planet]) === sign) return 'fall';
  return 'peregrine';
}

const DIGNITY_TEXT: Record<Dignity, string> = {
  domicile: 'its own sign',
  exaltation: 'exalted',
  detriment: 'in detriment',
  fall: 'in its fall',
  peregrine: '',
};

const BODY: Record<Planet, Body> = {
  Sun: Body.Sun, Moon: Body.Moon, Mercury: Body.Mercury, Venus: Body.Venus,
  Mars: Body.Mars, Jupiter: Body.Jupiter, Saturn: Body.Saturn,
};

function longitude(planet: Planet, at: Date): number {
  if (planet === 'Sun') return SunPosition(at).elon;
  if (planet === 'Moon') return EclipticGeoMoon(at).lon;
  return Ecliptic(GeoVector(BODY[planet], at, true)).elon;
}

const signOf = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];

/** The sign a planet stands in (tropical, geocentric). */
export function planetSign(planet: Planet, at: Date): string {
  return signOf(longitude(planet, at));
}

/** Whether a planet appears to move backwards (the Sun and Moon never do). */
export function isRetrograde(planet: Planet, at: Date): boolean {
  if (planet === 'Sun' || planet === 'Moon') return false;
  const t = at.getTime();
  let d = longitude(planet, new Date(t + 43_200_000)) - longitude(planet, new Date(t - 43_200_000));
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d < 0;
}

export type Cycle = 'hour' | 'day' | 'moon' | 'phase' | 'sun' | 'planet' | 'motion';

export interface CycleLayer {
  cycle: Cycle;
  /** e.g. "Friday · Venus", "Moon in Libra · Venus", "Venus in Pisces — exalted" */
  label: string;
  /** True: in harmony with the working's planet; false: against it; null: neither. */
  aligned: boolean | null;
}

export interface Alignment {
  planet: Planet;
  layers: CycleLayer[];
  inHarmony: number;
  against: number;
}

/** A sign's lord for the working: its ruler, or the planet exalted there. */
function signLayer(cycle: 'moon' | 'sun', body: 'Moon' | 'Sun', planet: Planet, sign: string): CycleLayer {
  if (body === planet) {
    // The working's own luminary: judged by its dignity in the sign.
    const d = dignity(planet, sign);
    return {
      cycle,
      label: `${body} in ${sign}${DIGNITY_TEXT[d] ? ` — ${DIGNITY_TEXT[d]}` : ''}`,
      aligned: d === 'domicile' || d === 'exaltation' ? true : d === 'peregrine' ? null : false,
    };
  }
  const ruler = SIGN_RULER[sign];
  if (ruler === planet) return { cycle, label: `${body} in ${sign} · ${ruler}`, aligned: true };
  if (EXALTED_IN[sign] === planet) {
    return { cycle, label: `${body} in ${sign} · ${ruler}, where ${planet} is exalted`, aligned: true };
  }
  return { cycle, label: `${body} in ${sign} · ${ruler}`, aligned: null };
}

/**
 * How the cycles stand for a working of `planet` at a moment: the day, the
 * Moon's sign and phase, the Sun's sign, and the planet's own sign and motion.
 */
export function alignment(planet: Planet, at: Date, moonPrefs: MoonPreference[] = []): Alignment {
  const layers: CycleLayer[] = [];
  const dayRuler = DAY_RULER[at.getDay()];
  layers.push({ cycle: 'day', label: `${WEEKDAYS[at.getDay()]} · ${dayRuler}`, aligned: dayRuler === planet ? true : null });

  layers.push(signLayer('moon', 'Moon', planet, planetSign('Moon', at)));
  const moon = moonInfo(at);
  const waxing = moon.angle < 180;
  if (moonPrefs.length > 0) {
    const hit = moonPrefs.some((p) => moonMatches(moon.angle, p));
    layers.push({ cycle: 'phase', label: `${moon.phaseName}${hit ? ', as the working asks' : ''}`, aligned: hit ? true : false });
  } else {
    layers.push({
      cycle: 'phase',
      label: `${moon.phaseName} — ${waxing ? 'waxing, for drawing in' : 'waning, for releasing'}`,
      aligned: null,
    });
  }

  layers.push(signLayer('sun', 'Sun', planet, planetSign('Sun', at)));

  if (planet !== 'Sun' && planet !== 'Moon') {
    const sign = planetSign(planet, at);
    const d = dignity(planet, sign);
    layers.push({
      cycle: 'planet',
      label: `${planet} in ${sign}${DIGNITY_TEXT[d] ? ` — ${DIGNITY_TEXT[d]}` : ''}`,
      aligned: d === 'domicile' || d === 'exaltation' ? true : d === 'peregrine' ? null : false,
    });
    if (isRetrograde(planet, at)) layers.push({ cycle: 'motion', label: `${planet} retrograde`, aligned: false });
  }

  return {
    planet,
    layers,
    inHarmony: layers.filter((l) => l.aligned === true).length,
    against: layers.filter((l) => l.aligned === false).length,
  };
}

/** The planetary hour in force at a moment, at a place. */
export function currentHour(now: Date, lat: number, lon: number): PlanetaryHour | undefined {
  // Before sunrise, the hour belongs to the night of the day before.
  for (const day of [now, addDays(now, -1)]) {
    const hours = planetaryHours(day, lat, lon);
    const hour = hours?.find((h) => h.start <= now && now < h.end);
    if (hour) return hour;
  }
  return undefined;
}

/** The cycles as they stand now, with the planetary hour when a place is known. */
export function cyclesNow(planet: Planet, now: Date, place?: { lat: number; lon: number } | null): Alignment {
  const a = alignment(planet, now);
  const hour = place ? currentHour(now, place.lat, place.lon) : undefined;
  if (!hour) return a;
  const layer: CycleLayer = { cycle: 'hour', label: `Hour of ${hour.planet}`, aligned: hour.planet === planet ? true : null };
  return { ...a, layers: [layer, ...a.layers], inHarmony: a.inHarmony + (layer.aligned ? 1 : 0) };
}

export type AlignedSuggestion = DateSuggestion & { alignment: Alignment };

/**
 * Of the days in the window that meet the working's own conditions, the one
 * whose cycles stand most in harmony with its planet — earliest on a tie, and
 * never one whose working time falls while the moon is void of course.
 */
export function mostAlignedDate(plan: TimingPlan, from: Date, days = 180): AlignedSuggestion | undefined {
  if (!plan.planet || plan.fixedEvents.length > 0) return undefined;
  const planet = plan.planet;
  const ranked = qualifyingDays(plan, from, days)
    .map((ev) => ({ ...ev, alignment: alignment(planet, evaluationTime(ev.suggestion.date, plan.timeOfDay), plan.moon) }))
    .sort(
      (a, b) =>
        b.alignment.inHarmony - b.alignment.against - (a.alignment.inHarmony - a.alignment.against) ||
        a.suggestion.date.getTime() - b.suggestion.date.getTime()
    );
  for (const ev of ranked.slice(0, 20)) {
    const voids = voidsOn(plan, ev.suggestion.date);
    if (!voids.voidAtWorking || ev.fixedOccasion) return { ...ev.suggestion, ...voids, alignment: ev.alignment };
  }
  return undefined;
}
