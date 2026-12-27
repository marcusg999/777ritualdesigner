/**
 * The Chinese calendar: the sixty-day cycle of stems and branches, whose
 * twelve branches are the zodiac animals, and Lunar New Year.
 */
import { SearchMoonPhase, Seasons, SunPosition } from 'astronomy-engine';

export const ZODIAC_ANIMALS = [
  'Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig',
];
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

export type Phase = 'Wood' | 'Fire' | 'Earth' | 'Metal' | 'Water';
/** Each animal's fixed element (the element of its earthly branch). */
export const FIXED_ELEMENTS: Phase[] = [
  'Water', 'Earth', 'Wood', 'Wood', 'Earth', 'Fire', 'Fire', 'Earth', 'Metal', 'Metal', 'Earth', 'Water',
];
/** The Five Phases: each feeds the next, and each controls the one after that. */
export const GENERATES: Record<Phase, Phase> = { Wood: 'Fire', Fire: 'Earth', Earth: 'Metal', Metal: 'Water', Water: 'Wood' };
export const CONTROLS: Record<Phase, Phase> = { Wood: 'Earth', Earth: 'Water', Water: 'Fire', Fire: 'Metal', Metal: 'Wood' };

/** The element of a heavenly stem (0 = 甲). */
export const stemElement = (stem: number) => STEM_ELEMENTS[Math.floor(stem / 2)] as Phase;

export type BranchRelation = 'same' | 'trine' | 'friend' | 'clash' | 'none';
// The secret friends (六合).
const FRIEND = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];

/** How two animals stand to each other: one and the same, of a trine (三合), secret friends, or clashing (六冲). */
export function branchRelation(a: number, b: number): BranchRelation {
  if (a === b) return 'same';
  if ((a + 6) % 12 === b) return 'clash';
  if (a % 4 === b % 4) return 'trine';
  if (FRIEND[a] === b) return 'friend';
  return 'none';
}

const DAY = 86_400_000;

export interface SexagenaryDay {
  /** 0 = 甲子, the first of the sixty. */
  index: number;
  stem: number;
  branch: number;
  /** e.g. 丙午 */
  name: string;
  animal: string;
}

/** The place of a local calendar day in the unbroken sixty-day cycle, from its Julian day number. */
export function sexagenaryDay(day: Date): SexagenaryDay {
  const jdn = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / DAY) + 2_440_588;
  const index = (((jdn + 49) % 60) + 60) % 60;
  return {
    index,
    stem: index % 10,
    branch: index % 12,
    name: STEMS[index % 10] + BRANCHES[index % 12],
    animal: ZODIAC_ANIMALS[index % 12],
  };
}

/** The animal and element of a Chinese year (which begins at Lunar New Year). */
export function yearAnimal(year: number): { animal: string; element: string } {
  const n = ((year - 4) % 60 + 60) % 60;
  return { animal: ZODIAC_ANIMALS[n % 12], element: STEM_ELEMENTS[Math.floor((n % 10) / 2)] };
}

/** The branch of the solar-term month (the month pillar): the Tiger's month opens at Lichun, the Sun at 315°. */
export function solarMonthBranch(at: Date): number {
  const lon = SunPosition(at).elon;
  return (Math.floor((((lon - 315) % 360) + 360) % 360 / 30) + 2) % 12;
}

// The Chinese calendar is reckoned in Beijing time: UTC+8 since 1929, the
// meridian of Beijing (116°25′ E, UTC+7:45:40) before.
const STANDARD_SINCE = Date.UTC(1929, 0, 1);
const beijingOffset = (ms: number) => (ms < STANDARD_SINCE ? 27_940_000 : 8 * 3_600_000);
const beijingDay = (t: Date) => Math.floor((t.getTime() + beijingOffset(t.getTime())) / DAY);

/** The new moon that begins the lunar month containing the given instant's Beijing date. */
function monthStart(t: Date): Date {
  let m = SearchMoonPhase(0, new Date(t.getTime() - 31 * DAY), 32)!.date;
  for (;;) {
    const next = SearchMoonPhase(0, new Date(m.getTime() + DAY), 32)!.date;
    if (beijingDay(next) > beijingDay(t)) return m;
    m = next;
  }
}

/** Whether a lunar month holds a principal term (zhongqi) — the Sun crossing a multiple of 30°. */
function hasZhongqi(start: Date, next: Date): boolean {
  const sign = (d: number) => Math.floor(SunPosition(new Date(d * DAY - beijingOffset(d * DAY))).elon / 30);
  return sign(beijingDay(start)) !== sign(beijingDay(next));
}

/**
 * Lunar New Year: the start of the second lunar month after the one holding
 * the winter solstice — or the third, when a leap month (a month without a
 * principal term) falls between.
 */
export function lunarNewYear(year: number): Date {
  const m11 = monthStart(Seasons(year - 1).dec_solstice.date);
  const nextM11 = monthStart(Seasons(year).dec_solstice.date);
  const moons = [m11];
  while (beijingDay(moons[moons.length - 1]) < beijingDay(nextM11)) {
    moons.push(SearchMoonPhase(0, new Date(moons[moons.length - 1].getTime() + DAY), 32)!.date);
  }
  // Thirteen months between the solstices: the first without a principal term is the leap month.
  let leap = -1;
  if (moons.length - 1 === 13) {
    for (let k = 1; k < 13 && leap < 0; k++) if (!hasZhongqi(moons[k], moons[k + 1])) leap = k;
  }
  const newYear = moons[leap === 1 || leap === 2 ? 3 : 2];
  const d = new Date(beijingDay(newYear) * DAY);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** The Chinese year a local day belongs to: it begins at Lunar New Year. */
export function chineseYearOf(day: Date): number {
  return day >= lunarNewYear(day.getFullYear()) ? day.getFullYear() : day.getFullYear() - 1;
}

export interface AnimalYear {
  /** The Gregorian year in which this Chinese year begins. */
  year: number;
  animal: string;
  element: string;
  /** Lunar New Year, and the last day before the next one. */
  start: Date;
  end: Date;
}

function animalYear(year: number): AnimalYear {
  const next = lunarNewYear(year + 1);
  return {
    year,
    ...yearAnimal(year),
    start: lunarNewYear(year),
    end: new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1),
  };
}

/** An animal's most recent past year, its current year if this is one, and its next. */
export function animalYears(branch: number, now: Date): { past: AnimalYear; current?: AnimalYear; next: AnimalYear } {
  const thisYear = chineseYearOf(now);
  const sinceLatest = (((thisYear - 4 - branch) % 12) + 12) % 12;
  const latest = thisYear - sinceLatest;
  if (sinceLatest === 0) return { past: animalYear(latest - 12), current: animalYear(latest), next: animalYear(latest + 12) };
  return { past: animalYear(latest), next: animalYear(latest + 12) };
}
