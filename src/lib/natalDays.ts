/**
 * The Almanac read for one person: each day's Tara Bala and Chandra Bala from
 * their birth Moon, their own days in the month (the birth star's days, the
 * Vedic and the calendar birthday, the start of a sub-period), and the
 * transits (gochara) of the nine grahas counted from the birth Moon.
 */
import { grahaInfo, grahaPositions, nakshatraAt, rashiOf, siderealLongitude, type Graha } from './jyotish';
import { sunriseOn, type Place } from './panchang';
import { antardashas, chandraBala, mahadashas, taraOf, type BirthChart, type Period, type Tara } from './birthchart';

export type Verdict = 'good' | 'poor' | 'mixed';

export interface PersonalEvent {
  kind: 'birth-star' | 'vedic-birthday' | 'birthday' | 'period';
  title: string;
  detail: string;
}

export interface PersonalDay {
  /** The tara of the Moon's nakshatra at sunrise, counted from the birth nakshatra. */
  tara: Tara;
  /** The Moon's sign at sunrise counted from the birth Moon's (1–12), and whether that is strong. */
  chandra: { house: number; good: boolean };
  /** Good: a favourable tara with a strong Moon. Poor: an unfavourable tara, or the 8th sign (Chandrashtama). */
  verdict: Verdict;
  events: PersonalEvent[];
}

const SAME_DAY = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function verdictOf(tara: Tara, chandra: { house: number; good: boolean }): Verdict {
  if (tara.good === false || chandra.house === 8) return 'poor';
  if (tara.good === true && chandra.good) return 'good';
  return 'mixed';
}

/** Every sub-period (antardasha) of the 120-year cycle, in order. */
function subPeriods(chart: BirthChart): Array<Period & { maha: Graha }> {
  return mahadashas(chart.moon.lon, chart.moment).flatMap((m) => antardashas(m).map((a) => ({ ...a, maha: m.lord })));
}

const name = (g: Graha) => grahaInfo(g).sanskrit;

/** The practitioner's reading of each of the given days, judged at sunrise. */
export function personalDays(chart: BirthChart, days: Date[], place?: Place | null): PersonalDay[] {
  const birthStar = chart.moon.nakshatra;
  const sunRashi = chart.grahas.find((g) => g.graha === 'Sun')!.rashi;
  const born = chart.moment;
  const periods = subPeriods(chart);
  return days.map((day) => {
    const sunrise = sunriseOn(day, place);
    const n = nakshatraAt(sunrise);
    const tara = taraOf(birthStar.index, n.index);
    const chandra = chandraBala(chart.moon.rashi.index, rashiOf(siderealLongitude('Moon', sunrise)).index);
    const events: PersonalEvent[] = [];
    if (n.index === birthStar.index) {
      // The Vedic birthday: the day in the solar month of birth on which the Moon returns to the birth star.
      if (rashiOf(siderealLongitude('Sun', sunrise)).index === sunRashi.index && day > born) {
        events.push({
          kind: 'vedic-birthday',
          title: 'Your Vedic birthday',
          detail: `The Sun in ${sunRashi.name} and the Moon in ${birthStar.name}, as at your birth: the day the tradition keeps as the birthday (janma nakshatra), with a puja to the birth star’s deity, ${birthStar.deity.split(',')[0]}.`,
        });
      } else {
        events.push({
          kind: 'birth-star',
          title: 'Your birth star',
          detail: `The Moon is in ${birthStar.name}, your janma nakshatra: a day for honouring its deity, ${birthStar.deity.split(',')[0]}, and for care of the body; the muhurta texts hold it mixed for beginning new work.`,
        });
      }
    }
    if (day.getMonth() === born.getMonth() && day.getDate() === born.getDate() && day.getFullYear() > born.getFullYear()) {
      events.push({
        kind: 'birthday',
        title: 'Your birthday',
        detail: `${day.getFullYear() - born.getFullYear()} years since your birth, by the calendar.`,
      });
    }
    const starting = periods.find((p) => SAME_DAY(p.start, day) && p.start > born);
    if (starting) {
      events.push({
        kind: 'period',
        title: `${name(starting.maha)}–${name(starting.lord)} begins`,
        detail:
          starting.lord === starting.maha
            ? `A new great period begins: ${name(starting.maha)}’s, for ${grahaInfo(starting.maha).dashaYears} years, opening with its own sub-period.`
            : `A new sub-period of your ${name(starting.maha)} great period: ${name(starting.lord)}’s, until ${starting.end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}.`,
      });
    }
    return { tara, chandra, verdict: verdictOf(tara, chandra), events };
  });
}

// ─── Gochara: the transits counted from the birth Moon ──────────────────────

/** The houses from the birth Moon in which each graha's transit is favourable (Phaladeepika; vedha not applied). */
export const GOCHARA_GOOD: Record<Graha, number[]> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11],
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 11],
  Ketu: [3, 6, 11],
};

export interface Transit {
  graha: Graha;
  house: number;
  good: boolean;
}

/** Where each graha stands at `at`, counted in signs from the birth Moon. */
export function gochara(chart: BirthChart, at: Date): Transit[] {
  return grahaPositions(at).map((p) => {
    const house = ((p.rashi.index - chart.moon.rashi.index + 12) % 12) + 1;
    return { graha: p.graha, house, good: GOCHARA_GOOD[p.graha].includes(house) };
  });
}

/** Shani's long transits from the birth Moon that the tradition names: Sade Sati (12th, 1st, 2nd), Kantaka (4th), Ashtama (8th). */
export function shaniTransit(transits: Transit[]): string | undefined {
  const house = transits.find((t) => t.graha === 'Saturn')!.house;
  if (house === 12) return 'Sade Sati, its first phase: Shani in the sign before your Moon’s, for about two and a half years';
  if (house === 1) return 'Sade Sati, its peak: Shani passing over your birth Moon’s sign';
  if (house === 2) return 'Sade Sati, its last phase: Shani in the sign after your Moon’s';
  if (house === 4) return 'Kantaka Shani: Shani in the 4th from your Moon, a strain on home and peace';
  if (house === 8) return 'Ashtama Shani: Shani in the 8th from your Moon, a time for caution';
  return undefined;
}
