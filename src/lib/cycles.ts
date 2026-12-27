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
  CONTROLS,
  FIXED_ELEMENTS,
  GENERATES,
  ZODIAC_ANIMALS,
  branchRelation,
  chineseYearOf,
  sexagenaryDay,
  solarMonthBranch,
  stemElement,
} from './chinese';
import { hinduFestivals, sunriseOn, tithiAt, tithiName, type HinduFestival, type Place } from './panchang';
import {
  GRAHA_OF_DEITY,
  NATURES,
  dayWindows,
  grahaDignity,
  nakshatraAt,
  rashiOf,
  siderealLongitude,
  within,
  type NakshatraNature,
} from './jyotish';
import { chandraBala, taraOf } from './birthchart';
import {
  DAY_RULER,
  SIGNS,
  WEEKDAYS,
  addDays,
  evaluationTime,
  localDay,
  moonInfo,
  moonMatches,
  planetaryHours,
  qualifyingDays,
  sunSign,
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

export interface SkyPosition {
  planet: Planet;
  /** Geocentric ecliptic longitude (tropical), 0–360. */
  lon: number;
  sign: string;
  /** Degrees into the sign, 0–30. */
  degree: number;
  retrograde: boolean;
}

/** The seven planets in the order of the Chaldean spheres, nearest first. */
export const SPHERE_ORDER: Planet[] = ['Moon', 'Mercury', 'Venus', 'Sun', 'Mars', 'Jupiter', 'Saturn'];

/** Where each planet stands in the zodiac at a moment. */
export function skyPositions(at: Date): SkyPosition[] {
  return SPHERE_ORDER.map((planet) => {
    const lon = (((longitude(planet, at) % 360) + 360) % 360);
    return { planet, lon, sign: signOf(lon), degree: lon % 30, retrograde: isRetrograde(planet, at) };
  });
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

export type Cycle =
  | 'hour' | 'day' | 'moon' | 'phase' | 'sun' | 'planet' | 'motion'
  | 'tithi' | 'festival' | 'month' | 'year' | 'nakshatra' | 'rahu' | 'graha' | 'tara' | 'chandra';

export interface CycleLayer {
  cycle: Cycle;
  /** e.g. "Friday · Venus", "Moon in Libra · Venus", "Venus in Pisces — exalted" */
  label: string;
  /** True: in harmony with the working's planet; false: against it; null: neither. */
  aligned: boolean | null;
}

export interface Alignment {
  /** What the cycles are read for: a planet, a Hindu deity, a zodiac animal. */
  for: string;
  planet?: Planet;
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
export function alignment(planet: Planet, at: Date, moonPrefs: MoonPreference[] = [], vedic?: VedicTerms): Alignment {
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

  layers.push(...vedicLayers(at, vedic));
  return tally(planet, layers, planet);
}

// ─── Jyotish: the Moon's mansion and Rahu Kalam ─────────────────────────────

/** What the Vedic layers judge a working by: the natures of nakshatra that suit it, and its own mansions. */
export interface VedicTerms {
  natures: NakshatraNature[];
  own: string[];
  place?: Place | null;
  /** A Hindu god or graha the working is for, whose own the mansions are. */
  deity?: string;
  /** The practitioner's birth Moon, when they have saved a birth chart. */
  birth?: Natal | null;
}

/** The practitioner's birth Moon: its nakshatra (0–26), from which the taras count, and its sign (0–11), for Chandra Bala. */
export interface Natal {
  nakshatra: number;
  rashi?: number;
}

export const vedicTerms = (plan: TimingPlan, place?: Place | null, birth?: Natal | null): VedicTerms => ({
  natures: plan.natures,
  own: plan.ownNakshatras,
  place,
  deity: plan.hinduDeity,
  birth,
});

/**
 * Tara Bala: the Moon's nakshatra counted from the practitioner's own birth
 * nakshatra. Sampat, Kshema, Sadhana, Mitra and Parama Mitra favour a
 * beginning; Vipat, Pratyari and Naidhana warn against one.
 */
export function taraLayer(at: Date, birth: number): CycleLayer {
  const t = taraOf(birth, nakshatraAt(at).index);
  return { cycle: 'tara', label: `${t.name} tara for you · ${t.meaning.split(' — ')[0]}`, aligned: t.good };
}

const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

/**
 * Chandra Bala: the Moon's sign counted from the birth Moon's. Strong in the
 * 1st, 3rd, 6th, 7th, 10th and 11th; the 8th (Chandrashtama) is shunned for
 * any beginning; the rest are weak, but not counted against a working.
 */
export function chandraLayer(at: Date, birthRashi: number): CycleLayer {
  const { house, good } = chandraBala(birthRashi, rashiOf(siderealLongitude('Moon', at)).index);
  if (good) return { cycle: 'chandra', label: `Moon ${ORD[house]} from yours · Chandra Bala strong`, aligned: true };
  if (house === 8) return { cycle: 'chandra', label: 'Moon 8th from yours · Chandrashtama, avoid', aligned: false };
  return { cycle: 'chandra', label: `Moon ${ORD[house]} from yours · Chandra Bala weak`, aligned: null };
}

/** The layers the practitioner's own birth Moon adds: Tara Bala, and Chandra Bala when its sign is known. */
function natalLayers(at: Date, birth?: Natal | null): CycleLayer[] {
  if (!birth) return [];
  const layers = [taraLayer(at, birth.nakshatra)];
  if (birth.rashi != null) layers.push(chandraLayer(at, birth.rashi));
  return layers;
}

const HARSH: NakshatraNature[] = ['fierce', 'sharp'];

/**
 * The Moon's nakshatra for a working: in harmony when its presiding deity is
 * the power the work calls on, or its nature suits the work (soft for love,
 * sharp for banishing…); against it when a fierce or sharp mansion would
 * begin a gentle work, as the muhurta texts warn.
 */
export function nakshatraLayer(at: Date, v: VedicTerms): CycleLayer {
  const n = nakshatraAt(at);
  const nature = NATURES[n.nature].name.toLowerCase();
  if (v.own.includes(n.id)) {
    const label = !v.deity
      ? `mansion of ${n.deity.split(',')[0]}`
      : GRAHA_OF_DEITY[v.deity] === n.lord
        ? `ruled by ${v.deity}`
        : `${v.deity}’s own nakshatra`;
    return { cycle: 'nakshatra', label: `Moon in ${n.name}, ${label}`, aligned: true };
  }
  if (v.natures.includes(n.nature)) {
    return { cycle: 'nakshatra', label: `Moon in ${n.name} · ${nature}, as the work asks`, aligned: true };
  }
  const against = HARSH.includes(n.nature) && !v.natures.some((x) => HARSH.includes(x));
  return { cycle: 'nakshatra', label: `Moon in ${n.name} · ${nature}`, aligned: against ? false : null };
}

/** Rahu Kalam, if the moment falls in it: an eighth of the day held unfit for beginning anything. */
function rahuLayer(at: Date, place?: Place | null): CycleLayer | undefined {
  const w = dayWindows(localDay(at), place);
  return within(at, w.rahuKalam) ? { cycle: 'rahu', label: 'Rahu Kalam — begin outside it', aligned: false } : undefined;
}

function vedicLayers(at: Date, v?: VedicTerms): CycleLayer[] {
  if (!v) return [];
  const layers = [nakshatraLayer(at, v)];
  layers.push(...natalLayers(at, v.birth));
  const rahu = rahuLayer(at, v.place);
  return rahu ? [...layers, rahu] : layers;
}

function tally(forWhom: string, layers: CycleLayer[], planet?: Planet): Alignment {
  return {
    for: forWhom,
    planet,
    layers,
    inHarmony: layers.filter((l) => l.aligned === true).length,
    against: layers.filter((l) => l.aligned === false).length,
  };
}

// ─── The Hindu calendar ─────────────────────────────────────────────────────

/** The tithis kept for each deity every month (1–15 the waxing half, 16–30 the waning). */
const SACRED_TITHIS: Record<string, Array<{ tithi: number; name: string }>> = {
  Ganesha: [{ tithi: 4, name: 'Vinayaka Chaturthi' }, { tithi: 19, name: 'Sankashti Chaturthi' }],
  Shiva: [
    { tithi: 13, name: 'Pradosh' },
    { tithi: 28, name: 'Pradosh' },
    { tithi: 29, name: 'Masik Shivaratri' },
  ],
  Durga: [{ tithi: 8, name: 'Masik Durgashtami' }],
  Kali: [{ tithi: 30, name: 'Amavasya, the new moon' }],
  Lakshmi: [{ tithi: 15, name: 'Purnima, the full moon' }],
  Saraswati: [{ tithi: 5, name: 'Shukla Panchami' }],
};

/**
 * How a day stands for a Hindu deity: their weekday (vara), a tithi sacred to
 * them in force that day, and their festival if it is kept on it.
 */
export function hinduAlignment(
  deity: string,
  weekdays: number[],
  day: Date,
  place?: Place | null,
  festival?: HinduFestival,
  vedic?: VedicTerms
): Alignment {
  const layers: CycleLayer[] = [];
  if (weekdays.length > 0) {
    const theirs = weekdays.includes(day.getDay());
    layers.push({
      cycle: 'day',
      label: theirs ? `${WEEKDAYS[day.getDay()]} · ${deity}’s day` : WEEKDAYS[day.getDay()],
      aligned: theirs ? true : null,
    });
  }
  // The tithi at sunrise names the day; one that begins before evening is kept that night.
  const atSunrise = tithiAt(sunriseOn(day, place));
  const atEvening = tithiAt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 21));
  const sacred = (SACRED_TITHIS[deity] ?? []).find((s) => s.tithi === atSunrise || s.tithi === atEvening);
  layers.push({
    cycle: 'tithi',
    label: sacred
      ? sacred.name.startsWith(tithiName(sacred.tithi))
        ? sacred.name
        : `${tithiName(sacred.tithi)} — ${sacred.name}`
      : `Tithi ${tithiName(atSunrise)}`,
    aligned: sacred ? true : null,
  });
  if (festival) layers.push({ cycle: 'festival', label: festival.name, aligned: true });
  // The Moon's mansion at sunrise, which names the day in the Panchang.
  if (vedic) layers.push(nakshatraLayer(sunriseOn(day, place), vedic));
  layers.push(...natalLayers(sunriseOn(day, place), vedic?.birth));
  // A graha's own strength: its sign in the sidereal zodiac.
  const graha = GRAHA_OF_DEITY[deity];
  if (graha && graha !== 'Rahu' && graha !== 'Ketu') {
    const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
    const rashi = rashiOf(siderealLongitude(graha, noon));
    const d = grahaDignity(graha, rashi);
    layers.push({
      cycle: 'graha',
      label: `${deity} in ${rashi.name}${d ? ` — ${d}` : ''}`,
      aligned: d === 'exalted' || d === 'own sign' ? true : d === 'debilitated' ? false : null,
    });
  }
  return tally(deity, layers);
}

// ─── The Chinese calendar ───────────────────────────────────────────────────

const RELATION_ALIGNED = { same: true, trine: true, friend: true, clash: false, none: null } as const;

function relationText(of: number, animal: number, what: string): string {
  const r = branchRelation(of, animal);
  const name = ZODIAC_ANIMALS[of];
  if (r === 'same') return `the ${name}’s own ${what}`;
  if (r === 'trine') return `the ${name}’s ${what}, of its trine`;
  if (r === 'friend') return `the ${name}’s ${what}, its secret friend`;
  if (r === 'clash') return `the ${name}’s ${what}, its clash`;
  return `the ${name}’s ${what}`;
}

/**
 * How a moment stands for a zodiac animal: the day — on the animal's own days,
 * its heavenly stem's element against the animal's in the Five Phases — and
 * the solar-term month and the year, as its own, its trine or friend, or its clash.
 */
export function chineseAlignment(animal: number, at: Date, withHour = false): Alignment {
  const layers: CycleLayer[] = [];
  const name = ZODIAC_ANIMALS[animal];
  if (withHour) {
    const hour = Math.floor(((at.getHours() + 1) % 24) / 2);
    layers.push({
      cycle: 'hour',
      label: `Hour of the ${ZODIAC_ANIMALS[hour]}`,
      aligned: RELATION_ALIGNED[branchRelation(hour, animal)],
    });
  }

  const day = sexagenaryDay(at);
  if (day.branch === animal) {
    const stem = stemElement(day.stem);
    const own = FIXED_ELEMENTS[animal];
    const [text, aligned] =
      stem === own
        ? [`${stem} on ${own} — the ${name} in its own element`, true]
        : GENERATES[stem] === own
          ? [`${stem} feeds the ${name}’s ${own}`, true]
          : CONTROLS[stem] === own
            ? [`${stem} masters the ${name}’s ${own}`, false]
            : GENERATES[own] === stem
              ? [`the ${name}’s ${own} feeds ${stem}`, null]
              : [`the ${name}’s ${own} masters ${stem}`, null];
    layers.push({ cycle: 'day', label: `${day.name} · ${text}`, aligned });
  } else {
    layers.push({
      cycle: 'day',
      label: `${day.name} · ${relationText(day.branch, animal, 'day')}`,
      aligned: RELATION_ALIGNED[branchRelation(day.branch, animal)],
    });
  }

  const month = solarMonthBranch(at);
  layers.push({
    cycle: 'month',
    label: `${relationText(month, animal, 'month')}`.replace(/^t/, 'T'),
    aligned: RELATION_ALIGNED[branchRelation(month, animal)],
  });

  const yearBranch = (((chineseYearOf(at) - 4) % 12) + 12) % 12;
  const yr = branchRelation(yearBranch, animal);
  layers.push({
    cycle: 'year',
    // The animal's own year (běnmìngnián) is traditionally a testing one, not a blessing.
    label: yr === 'same' ? `The ${name}’s own year — běnmìngnián, a year of testing` : relationText(yearBranch, animal, 'year').replace(/^t/, 'T'),
    aligned: yr === 'same' ? null : RELATION_ALIGNED[yr],
  });
  return tally(`the ${name}`, layers);
}

// ─── Any working ────────────────────────────────────────────────────────────

/** How a working's own calendar stands on a day — Western, Hindu or Chinese. */
export function alignmentFor(
  plan: TimingPlan,
  date: Date,
  place?: Place | null,
  festival?: HinduFestival,
  birth?: Natal | null
): Alignment | undefined {
  const v = vedicTerms(plan, place, birth);
  if (plan.hinduDeity) return hinduAlignment(plan.hinduDeity, plan.weekdays, date, place, festival, v);
  if (plan.branches.length > 0) return chineseAlignment(plan.branches[0], evaluationTime(date, plan.timeOfDay));
  if (plan.planet) return alignment(plan.planet, evaluationTime(date, plan.timeOfDay), plan.moon, v);
  return undefined;
}

/** How a working's cycles stand right now. */
export function alignmentNow(plan: TimingPlan, now: Date, place?: Place | null, birth?: Natal | null): Alignment | undefined {
  const v = vedicTerms(plan, place, birth);
  if (plan.hinduDeity) {
    const today = localDay(now);
    const [festival] = hinduFestivals(today, addDays(today, 1), place, plan.hinduDeity);
    return hinduAlignment(plan.hinduDeity, plan.weekdays, today, place, festival, v);
  }
  if (plan.branches.length > 0) return chineseAlignment(plan.branches[0], now, true);
  if (plan.planet) return cyclesNow(plan.planet, now, place, v);
  return undefined;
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
export function cyclesNow(planet: Planet, now: Date, place?: { lat: number; lon: number } | null, vedic?: VedicTerms): Alignment {
  const a = alignment(planet, now, [], vedic);
  const hour = place ? currentHour(now, place.lat, place.lon) : undefined;
  if (!hour) return a;
  const layer: CycleLayer = { cycle: 'hour', label: `Hour of ${hour.planet}`, aligned: hour.planet === planet ? true : null };
  return { ...a, layers: [layer, ...a.layers], inHarmony: a.inHarmony + (layer.aligned ? 1 : 0) };
}

export type AlignedSuggestion = DateSuggestion & { alignment: Alignment };

const net = (a: Alignment) => a.inHarmony - a.against;
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Of the days in the window that meet the working's own conditions, the one
 * whose cycles stand most in harmony — earliest on a tie. For a Western
 * working these are its planet's cycles, and never a day whose working time
 * falls while the moon is void of course; for a Hindu deity, its weekday,
 * tithis and festivals; for a zodiac animal, its own days in the sixty-day
 * cycle, judged by the Five Phases, the month and the year.
 */
export function mostAlignedDate(
  plan: TimingPlan,
  from: Date,
  { days = 180, place, birth }: { days?: number; place?: Place | null; birth?: Natal | null } = {}
): AlignedSuggestion | undefined {
  if (plan.fixedEvents.length > 0) return undefined;
  if (plan.hinduDeity) return mostAlignedHindu(plan, from, days, place, birth);
  if (plan.branches.length > 0) {
    const ranked = qualifyingDays(plan, from, days)
      .map((ev) => ({ ...ev.suggestion, voids: [], alignment: alignmentFor(plan, ev.suggestion.date)! }))
      .sort((a, b) => net(b.alignment) - net(a.alignment) || a.date.getTime() - b.date.getTime());
    return ranked[0];
  }
  if (!plan.planet) return undefined;
  const planet = plan.planet;
  const ranked = qualifyingDays(plan, from, days)
    .map((ev) => ({
      ...ev,
      alignment: alignment(planet, evaluationTime(ev.suggestion.date, plan.timeOfDay), plan.moon, vedicTerms(plan, place, birth)),
    }))
    .sort(
      (a, b) => net(b.alignment) - net(a.alignment) || a.suggestion.date.getTime() - b.suggestion.date.getTime()
    );
  for (const ev of ranked.slice(0, 20)) {
    const voids = voidsOn(plan, ev.suggestion.date);
    if (!voids.voidAtWorking || ev.fixedOccasion) return { ...ev.suggestion, ...voids, alignment: ev.alignment };
  }
  return undefined;
}

function mostAlignedHindu(
  plan: TimingPlan,
  from: Date,
  days: number,
  place?: Place | null,
  birth?: Natal | null
): AlignedSuggestion | undefined {
  const start = localDay(from);
  const festivals = new Map(
    hinduFestivals(start, addDays(start, days), place, plan.hinduDeity).map((f) => [key(f.date), f])
  );
  let best: AlignedSuggestion | undefined;
  let bestScore = 0;
  for (let i = 0; i < days; i++) {
    const day = addDays(start, i);
    const festival = festivals.get(key(day));
    const a = hinduAlignment(plan.hinduDeity!, plan.weekdays, day, place, festival, vedicTerms(plan, place, birth));
    // A festival is the deity's great day, so it outranks a weekday and a tithi together; and the
    // deity's own monthly tithi outranks a mansion that merely suits the kind of work.
    const sacredTithi = a.layers.some((l) => l.cycle === 'tithi' && l.aligned);
    const score = net(a) + (festival ? 2 : 0) + (sacredTithi ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = {
        date: day,
        score,
        reasons: festival ? [festival.name] : [],
        moon: moonInfo(evaluationTime(day, plan.timeOfDay)),
        sign: sunSign(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12)),
        voids: [],
        festival,
        alignment: a,
      };
    }
  }
  return best;
}
