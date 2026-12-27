/**
 * Jyotish — the sidereal astrology of India — as natural cycles a working can
 * be timed by.
 *
 * The sidereal zodiac is measured from the fixed stars, not from the spring
 * equinox. The equinox slips back along the stars by about a degree every 72
 * years (the precession of the equinoxes), so the two zodiacs now differ by
 * the ayanamsa, about 24°. Positions here are the tropical ones that
 * astronomy-engine computes, less the Lahiri ayanamsa.
 *
 * The Panchang ("five limbs") describes each day by its weekday (vara), lunar
 * day (tithi), the Moon's mansion (nakshatra), the yoga of Sun and Moon, and
 * the half-tithi (karana). Rahu Kalam, Yamaganda and Gulika are eighths of the
 * daylight held unfit for beginning a work; Abhijit, the midday muhurta, and
 * Brahma muhurta before dawn are held auspicious.
 */
import { Body, Ecliptic, EclipticGeoMoon, GeoVector, MoonPhase, SunPosition } from 'astronomy-engine';
import { ayanamsa, sunTimes, tithiAt, tithiName, type Place } from './panchang';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const norm = (x: number) => ((x % 360) + 360) % 360;

export type Graha = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export interface GrahaInfo {
  graha: Graha;
  sanskrit: string;
  /** Its entry in the Library. */
  entityId: string;
  glyph: string;
  /** Years of its period in the Vimshottari dasha. */
  dashaYears: number;
}

/** The Navagraha, the nine "graspers", in the order of the weekdays and then the nodes. */
export const NAVAGRAHA: GrahaInfo[] = [
  { graha: 'Sun', sanskrit: 'Surya', entityId: 'surya', glyph: '☉', dashaYears: 6 },
  { graha: 'Moon', sanskrit: 'Chandra', entityId: 'chandra', glyph: '☽', dashaYears: 10 },
  { graha: 'Mars', sanskrit: 'Mangala', entityId: 'mangala', glyph: '♂', dashaYears: 7 },
  { graha: 'Mercury', sanskrit: 'Budha', entityId: 'budha', glyph: '☿', dashaYears: 17 },
  { graha: 'Jupiter', sanskrit: 'Guru', entityId: 'guru', glyph: '♃', dashaYears: 16 },
  { graha: 'Venus', sanskrit: 'Shukra', entityId: 'shukra', glyph: '♀', dashaYears: 20 },
  { graha: 'Saturn', sanskrit: 'Shani', entityId: 'shani', glyph: '♄', dashaYears: 19 },
  { graha: 'Rahu', sanskrit: 'Rahu', entityId: 'rahu', glyph: '☊', dashaYears: 18 },
  { graha: 'Ketu', sanskrit: 'Ketu', entityId: 'ketu', glyph: '☋', dashaYears: 7 },
];
export const grahaInfo = (g: Graha) => NAVAGRAHA.find((x) => x.graha === g)!;

// ─── The twelve rashis ──────────────────────────────────────────────────────

export interface Rashi {
  id: string;
  index: number;
  name: string;
  /** The sign of the same name in the tropical zodiac. */
  western: string;
  meaning: string;
  lord: Graha;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  modality: 'Movable' | 'Fixed' | 'Dual';
  /** The part of Kalapurusha, the cosmic man, it governs. */
  body: string;
  exalted?: Graha;
  debilitated?: Graha;
}

const R = (
  name: string, western: string, meaning: string, lord: Graha, element: Rashi['element'], modality: Rashi['modality'],
  body: string, exalted?: Graha, debilitated?: Graha
) => ({ name, western, meaning, lord, element, modality, body, exalted, debilitated });

export const RASHIS: Rashi[] = [
  R('Mesha', 'Aries', 'the ram', 'Mars', 'Fire', 'Movable', 'the head', 'Sun', 'Saturn'),
  R('Vrishabha', 'Taurus', 'the bull', 'Venus', 'Earth', 'Fixed', 'the face and throat', 'Moon'),
  R('Mithuna', 'Gemini', 'the couple', 'Mercury', 'Air', 'Dual', 'the shoulders and arms'),
  R('Karka', 'Cancer', 'the crab', 'Moon', 'Water', 'Movable', 'the chest and heart', 'Jupiter', 'Mars'),
  R('Simha', 'Leo', 'the lion', 'Sun', 'Fire', 'Fixed', 'the belly'),
  R('Kanya', 'Virgo', 'the maiden', 'Mercury', 'Earth', 'Dual', 'the waist and bowels', 'Mercury', 'Venus'),
  R('Tula', 'Libra', 'the balance', 'Venus', 'Air', 'Movable', 'the lower belly', 'Saturn', 'Sun'),
  R('Vrischika', 'Scorpio', 'the scorpion', 'Mars', 'Water', 'Fixed', 'the loins', undefined, 'Moon'),
  R('Dhanu', 'Sagittarius', 'the bow', 'Jupiter', 'Fire', 'Dual', 'the thighs'),
  R('Makara', 'Capricorn', 'the sea-monster', 'Saturn', 'Earth', 'Movable', 'the knees', 'Mars', 'Jupiter'),
  R('Kumbha', 'Aquarius', 'the water-pot', 'Saturn', 'Air', 'Fixed', 'the calves'),
  R('Meena', 'Pisces', 'the fish', 'Jupiter', 'Water', 'Dual', 'the feet', 'Venus', 'Mercury'),
].map((r, index) => ({ ...r, index, id: r.name.toLowerCase() }));

export const rashiOf = (siderealLon: number) => RASHIS[Math.floor(norm(siderealLon) / 30)];

// ─── The twenty-seven nakshatras ────────────────────────────────────────────

/**
 * The muhurta texts sort the nakshatras by nature, each fit for its own kind
 * of work: fixed for what should last, movable for travel and change, fierce
 * for bold force, mixed for daily work and fire rites, swift for quick ends,
 * soft for love and the arts, sharp for severing and banishing.
 */
export type NakshatraNature = 'fixed' | 'movable' | 'fierce' | 'mixed' | 'swift' | 'soft' | 'sharp';

export const NATURES: Record<NakshatraNature, { name: string; sanskrit: string; suits: string }> = {
  fixed: { name: 'Fixed', sanskrit: 'Dhruva', suits: 'what should last — foundations, planting, building, vows and marriage, buying land' },
  movable: { name: 'Movable', sanskrit: 'Chara', suits: 'travel and change — journeys, vehicles, moving house, gardens' },
  fierce: { name: 'Fierce', sanskrit: 'Ugra', suits: 'bold force — confronting an enemy, fire, courage, decisive action' },
  mixed: { name: 'Mixed', sanskrit: 'Mishra', suits: 'everyday work and fire rites' },
  swift: { name: 'Swift', sanskrit: 'Kshipra', suits: 'quick results — healing and medicine, trade, learning, beginnings' },
  soft: { name: 'Soft', sanskrit: 'Mridu', suits: 'love and friendship, beauty, music and the arts, pleasure' },
  sharp: { name: 'Sharp', sanskrit: 'Tikshna', suits: 'severing and banishing — exorcism, cutting cords, breaking a hex' },
};

export interface Nakshatra {
  id: string;
  index: number;
  name: string;
  meaning: string;
  /** The deity who presides over it. */
  deity: string;
  /** Its lord in the Vimshottari dasha. */
  lord: Graha;
  symbol: string;
  /** The stars that mark it (the yogatara and its neighbours). */
  stars: string;
  nature: NakshatraNature;
}

const LORDS: Graha[] = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];

const N = (name: string, meaning: string, deity: string, symbol: string, stars: string, nature: NakshatraNature) =>
  ({ name, meaning, deity, symbol, stars, nature });

export const NAKSHATRAS: Nakshatra[] = [
  N('Ashwini', 'the horsewoman', 'the Ashvins, the twin horsemen and physicians of the gods', 'a horse’s head', 'β and γ Arietis (Sheratan, Mesarthim)', 'swift'),
  N('Bharani', 'the bearer', 'Yama, lord of death', 'the yoni', '35, 39 and 41 Arietis', 'fierce'),
  N('Krittika', 'the cutters', 'Agni, the sacred fire', 'a razor, a flame', 'the Pleiades', 'mixed'),
  N('Rohini', 'the red one', 'Prajapati (Brahma), the creator', 'an ox cart', 'Aldebaran and the Hyades', 'fixed'),
  N('Mrigashira', 'the deer’s head', 'Soma, the Moon and the sacred draught', 'a deer’s head', 'λ Orionis (Meissa)', 'soft'),
  N('Ardra', 'the moist one', 'Rudra, the storm (Shiva)', 'a teardrop', 'Betelgeuse', 'sharp'),
  N('Punarvasu', 'the return of the light', 'Aditi, mother of the gods', 'a bow and quiver', 'Castor and Pollux', 'movable'),
  N('Pushya', 'the nourisher', 'Brihaspati, guru of the gods', 'a cow’s udder', 'γ, δ and θ Cancri', 'swift'),
  N('Ashlesha', 'the embrace', 'the Nagas, the serpents', 'a coiled serpent', 'the head of Hydra', 'sharp'),
  N('Magha', 'the mighty', 'the Pitris, the ancestors', 'a royal throne', 'Regulus', 'fierce'),
  N('Purva Phalguni', 'the former red one', 'Bhaga, god of fortune and delight', 'the front legs of a bed', 'δ and θ Leonis (Zosma, Chertan)', 'fierce'),
  N('Uttara Phalguni', 'the latter red one', 'Aryaman, god of contracts and marriage', 'the back legs of a bed', 'Denebola', 'fixed'),
  N('Hasta', 'the hand', 'Savitr, the vivifying Sun', 'an open hand', 'the four stars of Corvus', 'swift'),
  N('Chitra', 'the bright one', 'Tvashtar (Vishvakarma), the divine craftsman', 'a bright jewel', 'Spica', 'soft'),
  N('Swati', 'the independent one', 'Vayu, the wind', 'a young shoot swaying in the wind', 'Arcturus', 'movable'),
  N('Vishakha', 'the forked branch', 'Indra and Agni together', 'a triumphal arch', 'α and β Librae', 'mixed'),
  N('Anuradha', 'following Radha', 'Mitra, god of friendship and alliance', 'a lotus', 'β, δ and π Scorpii', 'soft'),
  N('Jyeshtha', 'the eldest', 'Indra, king of the gods', 'a round amulet', 'Antares', 'sharp'),
  N('Mula', 'the root', 'Nirriti, goddess of dissolution', 'a bunch of roots', 'the Scorpion’s tail (Shaula, Lesath)', 'sharp'),
  N('Purva Ashadha', 'the former invincible one', 'Apas, the waters', 'a winnowing fan', 'δ and ε Sagittarii (Kaus Media, Kaus Australis)', 'fierce'),
  N('Uttara Ashadha', 'the latter invincible one', 'the Vishvedevas, all the gods', 'an elephant’s tusk', 'σ and ζ Sagittarii (Nunki, Ascella)', 'fixed'),
  N('Shravana', 'hearing', 'Vishnu', 'an ear, three footprints', 'Altair', 'movable'),
  N('Dhanishta', 'the wealthiest', 'the eight Vasus, gods of the elements', 'a drum', 'the diamond of Delphinus', 'movable'),
  N('Shatabhisha', 'a hundred healers', 'Varuna, lord of the cosmic waters', 'an empty circle', 'λ Aquarii', 'movable'),
  N('Purva Bhadrapada', 'the former lucky feet', 'Aja Ekapada, the one-footed goat', 'the front of a funeral cot', 'Markab and Scheat in Pegasus', 'fierce'),
  N('Uttara Bhadrapada', 'the latter lucky feet', 'Ahir Budhnya, the serpent of the deep', 'the back of a funeral cot', 'Algenib and Alpheratz', 'fixed'),
  N('Revati', 'the wealthy', 'Pushan, guardian of travellers and herds', 'a fish', 'ζ Piscium', 'soft'),
].map((n, index) => ({ ...n, index, id: n.name.toLowerCase().replace(/ /g, '-'), lord: LORDS[index % 9] }));

const SPAN = 360 / 27;
export const nakshatraOf = (siderealLon: number) => NAKSHATRAS[Math.floor(norm(siderealLon) / SPAN)];
/** The quarter (pada, 1–4) of its nakshatra a longitude falls in. */
export const padaOf = (siderealLon: number) => Math.floor((norm(siderealLon) % SPAN) / (SPAN / 4)) + 1;

// ─── Positions ──────────────────────────────────────────────────────────────

const BODY = { Mars: Body.Mars, Mercury: Body.Mercury, Jupiter: Body.Jupiter, Venus: Body.Venus, Saturn: Body.Saturn };

/** The Moon's mean ascending node (Meeus), tropical, in degrees. */
function meanNode(t: Date): number {
  const T = (t.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
  return norm(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000);
}

function tropical(g: Graha, t: Date): number {
  if (g === 'Sun') return SunPosition(t).elon;
  if (g === 'Moon') return EclipticGeoMoon(t).lon;
  if (g === 'Rahu') return meanNode(t);
  if (g === 'Ketu') return norm(meanNode(t) + 180);
  return Ecliptic(GeoVector(BODY[g], t, true)).elon;
}

/** A graha's sidereal (Lahiri) longitude, 0–360. */
export function siderealLongitude(g: Graha, t: Date): number {
  return norm(tropical(g, t) - ayanamsa(t));
}

export interface GrahaPosition {
  graha: Graha;
  lon: number;
  rashi: Rashi;
  degree: number;
  nakshatra: Nakshatra;
  pada: number;
  retrograde: boolean;
  dignity?: 'own sign' | 'exalted' | 'debilitated';
}

/** The dignity of a graha in a rashi: its own sign, exaltation or debilitation (the nodes have none here). */
export function grahaDignity(g: Graha, rashi: Rashi): GrahaPosition['dignity'] {
  if (rashi.exalted === g) return 'exalted';
  if (rashi.debilitated === g) return 'debilitated';
  if (rashi.lord === g) return 'own sign';
  return undefined;
}

/** Where each of the nine grahas stands in the sidereal zodiac. */
export function grahaPositions(t: Date): GrahaPosition[] {
  return NAVAGRAHA.map(({ graha }) => {
    const lon = siderealLongitude(graha, t);
    const rashi = rashiOf(lon);
    let retrograde = graha === 'Rahu' || graha === 'Ketu';
    if (graha !== 'Sun' && graha !== 'Moon' && !retrograde) {
      let d = tropical(graha, new Date(t.getTime() + 12 * HOUR)) - tropical(graha, new Date(t.getTime() - 12 * HOUR));
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      retrograde = d < 0;
    }
    return {
      graha, lon, rashi, degree: lon % 30, nakshatra: nakshatraOf(lon), pada: padaOf(lon), retrograde,
      dignity: grahaDignity(graha, rashi),
    };
  });
}

/** The next moment after `t` at which an increasing angle crosses a multiple of `step` degrees. */
function nextBoundary(angle: (t: Date) => number, step: number, t: Date, scanHours: number): Date {
  const target = (Math.floor(norm(angle(t)) / step) + 1) * step;
  const past = (x: Date) => norm(angle(x) - target + 180) - 180 >= 0;
  let lo = t.getTime();
  let hi = lo + scanHours * HOUR;
  while (!past(new Date(hi))) {
    lo = hi;
    hi += scanHours * HOUR;
  }
  while (hi - lo > MINUTE) {
    const mid = (lo + hi) / 2;
    if (past(new Date(mid))) hi = mid;
    else lo = mid;
  }
  return new Date(hi);
}

const moonSid = (t: Date) => siderealLongitude('Moon', t);

/** The Moon's nakshatra and pada at a moment, and when it passes into the next. */
export function moonNakshatra(t: Date): { nakshatra: Nakshatra; pada: number; ends: Date } {
  const lon = moonSid(t);
  return { nakshatra: nakshatraOf(lon), pada: padaOf(lon), ends: nextBoundary(moonSid, SPAN, t, 6) };
}

/** The Moon's nakshatra at a moment (without working out when it ends). */
export const nakshatraAt = (t: Date) => nakshatraOf(moonSid(t));

/** The Navagraha by the names of their Library entries. */
export const GRAHA_OF_DEITY: Record<string, Graha> = {
  Surya: 'Sun', Chandra: 'Moon', Mangala: 'Mars', Budha: 'Mercury', Brihaspati: 'Jupiter',
  Shukra: 'Venus', Shani: 'Saturn', Rahu: 'Rahu', Ketu: 'Ketu',
};

/** The next time the Moon enters a nakshatra, after `from`. */
export function nextMoonIn(n: Nakshatra, from: Date): { start: Date; end: Date } {
  let t = from;
  for (let i = 0; i < 30 && nakshatraOf(moonSid(t)).index !== n.index; i++) t = nextBoundary(moonSid, SPAN, t, 6);
  const start = t.getTime() === from.getTime() ? from : t;
  return { start, end: nextBoundary(moonSid, SPAN, new Date(start.getTime() + MINUTE), 6) };
}

/** The nakshatras that suit a working: its own mansions first, then those of a suitable nature. */
export function suitedNakshatras(natures: NakshatraNature[], own: string[]): Nakshatra[] {
  const first = own.map((id) => nakshatraById(id)!).filter(Boolean);
  return [...first, ...NAKSHATRAS.filter((n) => natures.includes(n.nature) && !own.includes(n.id))];
}

/** The next window, from `from`, when the Moon stands in one of these nakshatras. */
export function nextMoonInAny(list: Nakshatra[], from: Date): { nakshatra: Nakshatra; start: Date; end: Date } | undefined {
  let best: { nakshatra: Nakshatra; start: Date; end: Date } | undefined;
  for (const n of list) {
    const w = nextMoonIn(n, from);
    if (!best || w.start < best.start) best = { nakshatra: n, ...w };
  }
  return best;
}

/** When the Sun next enters a sidereal sign (its sankranti), after `from`. */
export function nextSankranti(from: Date): { rashi: Rashi; time: Date } {
  const sun = (t: Date) => siderealLongitude('Sun', t);
  const time = nextBoundary(sun, 30, from, 72);
  return { rashi: rashiOf(sun(new Date(time.getTime() + HOUR))), time };
}

// ─── Yogas and karanas ──────────────────────────────────────────────────────

/** The twenty-seven yogas of the Sun and Moon's joint motion; nine are held inauspicious. */
export const YOGAS: Array<{ name: string; meaning: string; inauspicious?: boolean }> = [
  { name: 'Vishkambha', meaning: 'the prop', inauspicious: true }, { name: 'Priti', meaning: 'affection' },
  { name: 'Ayushman', meaning: 'long life' }, { name: 'Saubhagya', meaning: 'good fortune' },
  { name: 'Shobhana', meaning: 'splendour' }, { name: 'Atiganda', meaning: 'great danger', inauspicious: true },
  { name: 'Sukarma', meaning: 'good deeds' }, { name: 'Dhriti', meaning: 'steadfastness' },
  { name: 'Shula', meaning: 'the spear', inauspicious: true }, { name: 'Ganda', meaning: 'danger', inauspicious: true },
  { name: 'Vriddhi', meaning: 'growth' }, { name: 'Dhruva', meaning: 'the fixed' },
  { name: 'Vyaghata', meaning: 'the blow', inauspicious: true }, { name: 'Harshana', meaning: 'joy' },
  { name: 'Vajra', meaning: 'the thunderbolt', inauspicious: true }, { name: 'Siddhi', meaning: 'accomplishment' },
  { name: 'Vyatipata', meaning: 'calamity', inauspicious: true }, { name: 'Variyana', meaning: 'comfort' },
  { name: 'Parigha', meaning: 'the bar', inauspicious: true }, { name: 'Shiva', meaning: 'the auspicious' },
  { name: 'Siddha', meaning: 'the accomplished' }, { name: 'Sadhya', meaning: 'the attainable' },
  { name: 'Shubha', meaning: 'the good' }, { name: 'Shukla', meaning: 'the bright' },
  { name: 'Brahma', meaning: 'purity' }, { name: 'Indra', meaning: 'the chief' },
  { name: 'Vaidhriti', meaning: 'division', inauspicious: true },
];

const yogaAngle = (t: Date) => norm(siderealLongitude('Sun', t) + siderealLongitude('Moon', t));

export function yogaAt(t: Date) {
  return { ...YOGAS[Math.floor(yogaAngle(t) / SPAN)], ends: nextBoundary(yogaAngle, SPAN, t, 6) };
}

const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];

/** The karana (half a tithi) at a moment. Vishti, also called Bhadra, is avoided for new work. */
export function karanaAt(t: Date): { name: string; inauspicious: boolean; ends: Date } {
  const k = Math.floor(MoonPhase(t) / 6);
  const name =
    k === 0 ? 'Kimstughna' : k === 57 ? 'Shakuni' : k === 58 ? 'Chatushpada' : k === 59 ? 'Naga' : MOVABLE_KARANAS[(k - 1) % 7];
  return { name, inauspicious: name === 'Vishti', ends: nextBoundary((x) => MoonPhase(x), 6, t, 3) };
}

// ─── The day ────────────────────────────────────────────────────────────────

export interface Window {
  start: Date;
  end: Date;
}

// Which eighth of the daylight each falls in, Sunday to Saturday.
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];
const LORD_OF_DAY: Graha[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
export const VARA = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara'];

export interface Panchang {
  date: Date;
  sunrise: Date;
  sunset: Date;
  vara: { name: string; lord: Graha };
  tithi: { number: number; name: string; ends: Date };
  nakshatra: { nakshatra: Nakshatra; pada: number; ends: Date };
  yoga: { name: string; meaning: string; inauspicious?: boolean; ends: Date };
  karana: { name: string; inauspicious: boolean; ends: Date };
  moonRashi: Rashi;
  sunRashi: Rashi;
  rahuKalam: Window;
  yamaganda: Window;
  gulika: Window;
  abhijit: Window;
  brahmaMuhurta: Window;
}

/** The day's divisions: sunrise and sunset, its three ill-timed eighths and its two good muhurtas. */
export function dayWindows(date: Date, place?: Place | null) {
  const { rise, set } = sunTimes(date, place);
  const day = set.getTime() - rise.getTime();
  const eighth = (part: number): Window => ({
    start: new Date(rise.getTime() + ((part - 1) * day) / 8),
    end: new Date(rise.getTime() + (part * day) / 8),
  });
  const wd = date.getDay();
  return {
    sunrise: rise,
    sunset: set,
    rahuKalam: eighth(RAHU_PART[wd]),
    yamaganda: eighth(YAMA_PART[wd]),
    gulika: eighth(GULIKA_PART[wd]),
    // The eighth of the day's fifteen muhurtas, astride noon.
    abhijit: { start: new Date(rise.getTime() + (7 * day) / 15), end: new Date(rise.getTime() + (8 * day) / 15) },
    // The fourteenth muhurta of the night: 96 to 48 minutes before sunrise.
    brahmaMuhurta: { start: new Date(rise.getTime() - 96 * MINUTE), end: new Date(rise.getTime() - 48 * MINUTE) },
  };
}

/** The daily Panchang for a day, read at sunrise at the place (6 am without one), as almanacs give it. */
export function panchangOn(date: Date, place?: Place | null): Panchang {
  const windows = dayWindows(date, place);
  const rise = windows.sunrise;
  const wd = date.getDay();
  const tithi = tithiAt(rise);
  return {
    date,
    ...windows,
    vara: { name: VARA[wd], lord: LORD_OF_DAY[wd] },
    tithi: { number: tithi, name: tithiName(tithi), ends: nextBoundary((x) => MoonPhase(x), 12, rise, 6) },
    nakshatra: moonNakshatra(rise),
    yoga: yogaAt(rise),
    karana: karanaAt(rise),
    moonRashi: rashiOf(moonSid(rise)),
    sunRashi: rashiOf(siderealLongitude('Sun', rise)),
  };
}

export const within = (t: Date, w: Window) => t >= w.start && t < w.end;

// ─── What suits a working ───────────────────────────────────────────────────

const NATURE_WORDS: Array<[NakshatraNature, RegExp]> = [
  ['soft', /\b(love|romance|attract|friend|beauty|glamour|art|arts|music|creativ|self[_ ]love|peace|forgiv|sensual|sexuality|enchant|devotion|pleasure|inner[_ ]child|harmony)/],
  ['sharp', /\b(banish|cord[_ ]cutting|hex|curse|exorc|binding|release|sever|cut|uncross|shadow|boundar|break)/],
  ['fierce', /\b(courage|strength|victory|protect|war|warrior|confiden|empower|fire[_ ]magic|sovereign|compet|defen|justice|battle)/],
  ['fixed', /\b(abundan|money|wealth|prosper|career|home|family|fertil|ground|earth[_ ]magic|manifest|patience|marriage|commit|stabil|foundation|completion|initiation|build)/],
  ['movable', /\b(travel|journey|road[_ ]opening|opening[_ ]doors|change|transform|astral|air[_ ]magic|shapeshift|move|freedom|renewal)/],
  ['swift', /\b(heal|health|communicat|wisdom|memory|clarity|learn|study|luck|success|trade|business|divination|intuition|psychic|knowledge|focus)/],
];

/** The natures of nakshatra that suit a working, from its words (intent id, label and tags, or a figure's tags). */
export function naturesFor(words: string): NakshatraNature[] {
  const text = words.toLowerCase();
  const out = NATURE_WORDS.filter(([, re]) => re.test(text)).map(([n]) => n);
  return out.length > 0 ? out : ['mixed'];
}

/** Nakshatras whose presiding deity is the very power a working calls on. */
export const INTENT_NAKSHATRAS: Record<string, string[]> = {
  healing: ['ashwini', 'shatabhisha'],
  ancestor_veneration: ['magha'],
  death_and_dying: ['bharani'],
  fire_magic: ['krittika'],
  water_magic: ['purva-ashadha', 'shatabhisha'],
  air_magic: ['swati'],
  sun_magic: ['hasta'],
  moon_magic: ['mrigashira'],
  manifestation: ['rohini'],
  creativity: ['chitra'],
  wisdom: ['pushya'],
  friendship: ['anuradha'],
  love: ['purva-phalguni', 'anuradha'],
  luck: ['purva-phalguni'],
  travel: ['revati', 'ashwini'],
  rebirth: ['punarvasu'],
  renewal: ['punarvasu'],
  transformation: ['mula'],
  release: ['mula'],
  sovereignty: ['magha', 'jyeshtha'],
  communication: ['shravana'],
  memory: ['shravana'],
  abundance: ['dhanishta', 'revati'],
  money: ['dhanishta'],
  nature_spirits: ['ashlesha'],
};

/** Each Hindu god's own nakshatra(s): their birth star, or the one they preside over. */
export const DEITY_NAKSHATRAS: Record<string, string[]> = {
  Shiva: ['ardra'],
  Vishnu: ['shravana'],
  Krishna: ['rohini'],
  Rama: ['punarvasu'],
  Indra: ['jyeshtha'],
  Brahma: ['rohini'],
  Saraswati: ['mula'],
  Surya: ['krittika', 'uttara-phalguni', 'uttara-ashadha', 'hasta'],
  Chandra: ['rohini', 'hasta', 'shravana', 'mrigashira'],
  Mangala: ['mrigashira', 'chitra', 'dhanishta'],
  Budha: ['ashlesha', 'jyeshtha', 'revati'],
  Brihaspati: ['punarvasu', 'vishakha', 'purva-bhadrapada', 'pushya'],
  Shukra: ['bharani', 'purva-phalguni', 'purva-ashadha'],
  Shani: ['pushya', 'anuradha', 'uttara-bhadrapada'],
  Rahu: ['ardra', 'swati', 'shatabhisha'],
  Ketu: ['ashwini', 'magha', 'mula'],
};

export const nakshatraById = (id: string) => NAKSHATRAS.find((n) => n.id === id);
export const rashiById = (id: string) => RASHIS.find((r) => r.id === id);
export const grahaByEntity = (entityId: string) => NAVAGRAHA.find((g) => g.entityId === entityId);

/** Where a Library figure stands in the sidereal sky: a graha's signs and mansions, or a god's own nakshatra. */
export function skyPlacesOf(entityId: string, name: string): Array<{ label: string; href: string; role: string }> {
  const out: Array<{ label: string; href: string; role: string }> = [];
  const g = grahaByEntity(entityId);
  if (g) {
    for (const r of RASHIS) {
      const role = [r.lord === g.graha && 'its own sign', r.exalted === g.graha && 'exalted', r.debilitated === g.graha && 'debilitated']
        .filter(Boolean)
        .join(' and ');
      if (role) out.push({ label: `${r.name} (${r.western})`, href: `/sidereal/?rashi=${r.id}`, role });
    }
    for (const n of NAKSHATRAS.filter((x) => x.lord === g.graha)) {
      out.push({ label: n.name, href: `/sidereal/?nakshatra=${n.id}`, role: 'lord of the nakshatra' });
    }
    return out;
  }
  for (const id of DEITY_NAKSHATRAS[name] ?? []) {
    const n = nakshatraById(id)!;
    out.push({ label: n.name, href: `/sidereal/?nakshatra=${n.id}`, role: `${name}’s own nakshatra` });
  }
  return out;
}
