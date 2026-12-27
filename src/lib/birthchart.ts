/**
 * The birth chart of Jyotish (the janma kundali): the rising sign (lagna) and
 * the nine grahas in the sidereal zodiac at the moment and place of birth,
 * read in whole-sign houses; the Navamsa; the Vimshottari dasha periods from
 * the Moon's nakshatra; and the two personal measures the muhurta texts use
 * to time a working for one person — Tara Bala and Chandra Bala.
 */
import { SiderealTime } from 'astronomy-engine';
import { ayanamsa } from './panchang';
import {
  NAKSHATRAS,
  RASHIS,
  grahaInfo,
  grahaPositions,
  nakshatraOf,
  padaOf,
  rashiOf,
  type Graha,
  type GrahaPosition,
  type Nakshatra,
  type Rashi,
} from './jyotish';

const DEG = Math.PI / 180;
const DAY = 86_400_000;
const norm = (x: number) => ((x % 360) + 360) % 360;

// ─── The moment of birth ────────────────────────────────────────────────────

export interface BirthData {
  /** The date of birth, YYYY-MM-DD, as the calendar on the wall read it. */
  date: string;
  /** The time of birth, HH:MM local; null when not known. */
  time: string | null;
  lat: number;
  lon: number;
  /** The IANA time zone of the place of birth, e.g. "Asia/Kolkata". */
  tz: string;
  /** A name for the place, only for display. */
  place?: string;
}

/** Minutes the zone's clocks stood ahead of UTC at a moment (with the zone's daylight saving then). */
export function tzOffsetMinutes(t: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(t);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return Math.round((asUtc - Math.floor(t.getTime() / 1000) * 1000) / 60_000);
}

/** The moment a local date and time named in a time zone (its offset taken at that very time). */
export function zonedTime(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let t = wall - tzOffsetMinutes(new Date(wall), tz) * 60_000;
  // Once more, in case the guess crossed a change of clocks.
  t = wall - tzOffsetMinutes(new Date(t), tz) * 60_000;
  return new Date(t);
}

/** A real calendar day, YYYY-MM-DD (no 31st of April). */
const realDate = (d: string) => {
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return t.getUTCFullYear() === +m[1] && t.getUTCMonth() === +m[2] - 1 && t.getUTCDate() === +m[3];
};

export const isValidBirth = (b: BirthData) =>
  realDate(b.date) &&
  (b.time === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) &&
  Number.isFinite(b.lat) &&
  Number.isFinite(b.lon) &&
  Math.abs(b.lat) <= 66 && // the ascendant is ill-defined inside the polar circles
  Math.abs(b.lon) <= 180 &&
  !!b.tz;

// ─── The rising sign ────────────────────────────────────────────────────────

/** The sidereal longitude rising on the eastern horizon at a moment and place. */
export function ascendant(t: Date, lat: number, lon: number): number {
  const T = (t.getTime() / DAY + 2440587.5 - 2451545.0) / 36525;
  const eps = (23.4392911 - 0.0130042 * T) * DEG;
  const ramc = norm(SiderealTime(t) * 15 + lon) * DEG;
  const tropical = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * DEG) * Math.sin(eps)));
  return norm(tropical / DEG - ayanamsa(t));
}

/** The sign of the Navamsa (D9), the ninth-part chart: 3°20′ to each, counted on through the zodiac. */
export const navamsaOf = (lon: number): Rashi => RASHIS[Math.floor((norm(lon) * 9) / 30) % 12];

// ─── The twelve houses ──────────────────────────────────────────────────────

export interface Bhava {
  n: number;
  sanskrit: string;
  governs: string;
  /** The Generator's workings that are matters of this house. */
  intents: string[];
}

/** The twelve bhavas, their matters as Parashara gives them, and the workings that belong to each. */
export const BHAVAS: Bhava[] = [
  { n: 1, sanskrit: 'Tanu', governs: 'the self, the body, vitality and how one meets the world', intents: ['confidence', 'strength', 'empowerment', 'self_love', 'glamour'] },
  { n: 2, sanskrit: 'Dhana', governs: 'wealth, speech, food and the family one is born to', intents: ['money', 'abundance', 'prosperity_consciousness', 'abundance_mindset'] },
  { n: 3, sanskrit: 'Sahaja', governs: 'courage, effort, siblings, skill of hand and short journeys', intents: ['courage', 'communication', 'travel'] },
  { n: 4, sanskrit: 'Sukha', governs: 'home, mother, land, vehicles and the peace of the heart', intents: ['family', 'peace', 'grounding'] },
  { n: 5, sanskrit: 'Putra', governs: 'children, creativity, intellect, mantra and the merit of past lives', intents: ['creativity', 'fertility', 'inner_child', 'devotion'] },
  { n: 6, sanskrit: 'Ari', governs: 'enemies, illness, debt, rivals and daily service', intents: ['protection', 'healing', 'banishing', 'hex_breaking', 'boundaries'] },
  { n: 7, sanskrit: 'Yuvati', governs: 'the partner, marriage, contracts and open dealings with others', intents: ['love', 'sacred_sexuality', 'friendship'] },
  { n: 8, sanskrit: 'Randhra', governs: 'longevity, the hidden and occult, sudden change and inheritance', intents: ['transformation', 'shadow_work', 'rebirth', 'death_and_dying', 'psychic_development'] },
  { n: 9, sanskrit: 'Dharma', governs: 'fortune, the guru, faith, father and long pilgrimage', intents: ['wisdom', 'luck', 'initiation', 'road_opening', 'spiritual_awakening'] },
  { n: 10, sanskrit: 'Karma', governs: 'career, standing, authority and one’s deeds in the world', intents: ['career', 'success', 'sovereignty'] },
  { n: 11, sanskrit: 'Labha', governs: 'gains, friends and the fulfilment of hopes', intents: ['manifestation', 'opening_doors', 'completion'] },
  { n: 12, sanskrit: 'Vyaya', governs: 'loss and letting go, sleep, foreign lands and liberation', intents: ['release', 'dreams', 'meditation', 'astral_travel', 'cord_cutting'] },
];

export const bhavaOfIntent = (intentId: string) => BHAVAS.find((b) => b.intents.includes(intentId));

// ─── The chart ──────────────────────────────────────────────────────────────

export interface ChartGraha extends GrahaPosition {
  house: number;
  navamsa: Rashi;
}

export interface BirthChart {
  moment: Date;
  timeKnown: boolean;
  /** The rising degree; absent when the time of birth is not known. */
  lagna?: { lon: number; rashi: Rashi; degree: number; nakshatra: Nakshatra; pada: number; navamsa: Rashi };
  /** The sign of the first house: the lagna's, or without a birth time the Moon's (Chandra lagna). */
  first: Rashi;
  grahas: ChartGraha[];
  moon: ChartGraha;
  /** Without a birth time, whether the Moon changed nakshatra during the day, so that it is uncertain. */
  moonUncertain: boolean;
}

export const houseFrom = (first: Rashi, r: Rashi) => ((r.index - first.index + 12) % 12) + 1;
export const rashiOfHouse = (first: Rashi, n: number) => RASHIS[(first.index + n - 1) % 12];

export function birthChart(b: BirthData): BirthChart {
  const timeKnown = b.time !== null;
  const moment = zonedTime(b.date, b.time ?? '12:00', b.tz);
  const positions = grahaPositions(moment);
  const moonPos = positions.find((p) => p.graha === 'Moon')!;
  let lagna: BirthChart['lagna'];
  if (timeKnown) {
    const lon = ascendant(moment, b.lat, b.lon);
    lagna = { lon, rashi: rashiOf(lon), degree: lon % 30, nakshatra: nakshatraOf(lon), pada: padaOf(lon), navamsa: navamsaOf(lon) };
  }
  const first = lagna?.rashi ?? moonPos.rashi;
  const grahas = positions.map((p) => ({ ...p, house: houseFrom(first, p.rashi), navamsa: navamsaOf(p.lon) }));
  let moonUncertain = false;
  if (!timeKnown) {
    const at = (time: string) => grahaPositions(zonedTime(b.date, time, b.tz)).find((p) => p.graha === 'Moon')!;
    moonUncertain = at('00:00').nakshatra.id !== at('23:59').nakshatra.id;
  }
  return { moment, timeKnown, lagna, first, grahas, moon: grahas.find((g) => g.graha === 'Moon')!, moonUncertain };
}

export const lordOfHouse = (chart: BirthChart, n: number): Graha => rashiOfHouse(chart.first, n).lord;

// ─── Vimshottari dasha ──────────────────────────────────────────────────────

export interface Period {
  lord: Graha;
  start: Date;
  end: Date;
}

const DASHA_ORDER: Graha[] = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
// A year of the dasha: the Julian year, as most software counts it.
const YEAR = 365.25 * DAY;
const years = (g: Graha) => grahaInfo(g).dashaYears;

/**
 * The nine great periods (mahadashas) of the 120-year cycle. The first is the
 * lord of the Moon's birth nakshatra, already part-spent by as much of the
 * nakshatra as the Moon had crossed — so it begins before birth.
 */
export function mahadashas(moonLon: number, birth: Date): Period[] {
  const span = 360 / 27;
  const n = NAKSHATRAS[Math.floor(norm(moonLon) / span)];
  const elapsed = (norm(moonLon) % span) / span;
  let at = birth.getTime() - elapsed * years(n.lord) * YEAR;
  const from = DASHA_ORDER.indexOf(n.lord);
  return Array.from({ length: 9 }, (_, i) => {
    const lord = DASHA_ORDER[(from + i) % 9];
    const start = new Date(at);
    at += years(lord) * YEAR;
    return { lord, start, end: new Date(at) };
  });
}

/** The nine sub-periods (antardashas, bhuktis) of a great period, beginning with its own lord. */
export function antardashas(p: Period): Period[] {
  const length = p.end.getTime() - p.start.getTime();
  let at = p.start.getTime();
  const from = DASHA_ORDER.indexOf(p.lord);
  return Array.from({ length: 9 }, (_, i) => {
    const lord = DASHA_ORDER[(from + i) % 9];
    const start = new Date(at);
    at += (length * years(lord)) / 120;
    return { lord, start, end: new Date(at) };
  });
}

export function dashaAt(moonLon: number, birth: Date, t: Date): { maha: Period; antar: Period } | undefined {
  // Past 120 years the cycle begins again.
  const cycle = 120 * YEAR;
  const start = mahadashas(moonLon, birth)[0].start.getTime();
  const shift = Math.floor((t.getTime() - start) / cycle) * cycle;
  const maha = mahadashas(moonLon, new Date(birth.getTime() + shift)).find((p) => p.start <= t && t < p.end);
  if (!maha) return undefined;
  return { maha, antar: antardashas(maha).find((p) => p.start <= t && t < p.end)! };
}

// ─── Tara Bala and Chandra Bala ─────────────────────────────────────────────

export interface Tara {
  n: number;
  name: string;
  meaning: string;
  /** true favours a beginning, false warns against one, null is mixed. */
  good: boolean | null;
}

/** The nine taras, counted from the birth nakshatra round the twenty-seven three times. */
export const TARAS: Tara[] = [
  { n: 1, name: 'Janma', meaning: 'birth — the body is sensitive; mixed for beginnings', good: null },
  { n: 2, name: 'Sampat', meaning: 'wealth — gain and success', good: true },
  { n: 3, name: 'Vipat', meaning: 'danger — loss and obstacles', good: false },
  { n: 4, name: 'Kshema', meaning: 'well-being — safety and prosperity', good: true },
  { n: 5, name: 'Pratyari', meaning: 'opposition — obstruction and enmity', good: false },
  { n: 6, name: 'Sadhana', meaning: 'achievement — the work is accomplished', good: true },
  { n: 7, name: 'Naidhana', meaning: 'destruction — the most harmful', good: false },
  { n: 8, name: 'Mitra', meaning: 'friend — support and goodwill', good: true },
  { n: 9, name: 'Parama Mitra', meaning: 'great friend — the most supportive', good: true },
];

/** The tara of a nakshatra for someone born in another (both by index, 0–26). */
export const taraOf = (birthNakshatra: number, nakshatra: number): Tara =>
  TARAS[((nakshatra - birthNakshatra + 27) % 27) % 9];

/** Chandra Bala: the Moon's place counted from the birth Moon's sign; strong in the 1st, 3rd, 6th, 7th, 10th and 11th. */
export function chandraBala(birthMoonRashi: number, moonRashi: number): { house: number; good: boolean } {
  const house = ((moonRashi - birthMoonRashi + 12) % 12) + 1;
  return { house, good: [1, 3, 6, 7, 10, 11].includes(house) };
}

// ─── What the chart asks of a working ───────────────────────────────────────

/** Grahas debilitated at birth, whose propitiation the tradition advises. */
export function weakGrahas(chart: BirthChart): ChartGraha[] {
  return chart.grahas.filter((g) => g.dignity === 'debilitated');
}
