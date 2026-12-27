/**
 * The holy days of the Western, pagan and African-diaspora calendars that
 * are not already a deity's own feast in the correspondence records: the
 * Christian year with its moveable feasts, the Roman and Athenian festivals,
 * the Norse and Slavic year, the Babylonian New Year, and the holy days of
 * Candomblé, Vodou and the wider African diaspora.
 */
import { Seasons } from 'astronomy-engine';
import { addDays, localDay, newMoons } from './timing';

export type HolidayTradition =
  | 'Christian'
  | 'Folk'
  | 'Roman'
  | 'Greek'
  | 'Egyptian'
  | 'Norse'
  | 'Slavic'
  | 'Babylonian'
  | 'Persian'
  | 'Mexican'
  | 'Candomblé'
  | 'Vodou'
  | 'African diaspora';

export interface Holiday {
  name: string;
  tradition: HolidayTradition;
  detail: string;
  /** A generator query that opens a fitting ritual. */
  query?: string;
  /** For a festival of several days, how many. */
  days?: number;
  /** The day it begins in a given year (local calendar days). */
  on: (year: number) => Date | undefined;
}

export interface HolidayOccurrence {
  date: Date;
  end?: Date;
  holiday: Holiday;
}

// ─── Date rules ─────────────────────────────────────────────────────────────

const fixed = (month: number, day: number) => (year: number) => new Date(year, month - 1, day);

/** Gregorian Easter Sunday (the anonymous Gregorian computus). */
export function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/** Orthodox Easter: the Julian computus, given as a Gregorian date. */
export function orthodoxEaster(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  // The Julian calendar runs 13 days behind the Gregorian from 1900 to 2099.
  return addDays(new Date(year, month - 1, day), 13);
}

const fromEaster = (offset: number) => (year: number) => addDays(easter(year), offset);
const fromOrthodoxEaster = (offset: number) => (year: number) => addDays(orthodoxEaster(year), offset);

/** The first given weekday (0 = Sunday) on or after a date. */
const weekdayFrom = (month: number, day: number, weekday: number) => (year: number) => {
  const d = new Date(year, month - 1, day);
  return addDays(d, (weekday - d.getDay() + 7) % 7);
};

const marchEquinox = (year: number) => localDay(Seasons(year).mar_equinox.date);


/**
 * A day of an Athenian month. The year began with the noumenia — the day after
 * the new moon — following the summer solstice. Months after the winter are
 * counted back from the next year's start, so an intercalary month (a second
 * Poseideon) never puts them out.
 */
const attic = (monthIndex: number, day: number) => (year: number) => {
  const solstice = Seasons(year).jun_solstice.date;
  const moons = newMoons(addDays(solstice, -200), addDays(solstice, 160));
  // The first new moon after this summer's solstice begins Hekatombaion.
  const i = moons.findIndex((m) => m > solstice);
  if (i < 0) return undefined;
  // Months 1–6 run on from this summer; months 7–12, in winter and spring,
  // belong to the year that began last summer and are counted back from this one.
  const m = moons[monthIndex <= 6 ? i + monthIndex - 1 : i - (13 - monthIndex)];
  return m ? addDays(localDay(m), day) : undefined;
};

/** A day of Nisannu, which began at the first crescent after the spring equinox. */
const nisannu = (day: number) => (year: number) => {
  const equinox = Seasons(year).mar_equinox.date;
  const [nm] = newMoons(equinox, addDays(equinox, 31));
  return nm ? addDays(localDay(nm), day) : undefined;
};

/** Lavagem do Bonfim: the Thursday before the second Sunday after Epiphany. */
const bonfim = (year: number) => {
  const firstSunday = weekdayFrom(1, 7, 0)(year);
  return addDays(firstSunday, 7 - 3);
};

// ─── The calendar ───────────────────────────────────────────────────────────

export const HOLIDAYS: Holiday[] = [
  // The Christian year — fixed feasts
  { name: 'Epiphany · Three Kings’ Day', tradition: 'Christian', on: fixed(1, 6), query: 'Archangel Gabriel',
    detail: 'The Magi come to the Christ child; Día de Reyes, when the Afro-Cuban cabildos once danced in Havana’s streets' },
  { name: 'Candlemas', tradition: 'Christian', on: fixed(2, 2), query: 'Brigid',
    detail: 'The Presentation in the Temple and the blessing of the year’s candles; la Candelaria' },
  { name: 'Saint Valentine’s Day', tradition: 'Christian', on: fixed(2, 14), query: 'love',
    detail: 'The feast of the martyr Valentine, a day of lovers since Chaucer' },
  { name: 'Saint Patrick’s Day', tradition: 'Christian', on: fixed(3, 17), query: 'luck',
    detail: 'The feast of Ireland’s patron saint' },
  { name: 'Lady Day · the Annunciation', tradition: 'Christian', on: fixed(3, 25), query: 'Archangel Gabriel',
    detail: 'Gabriel’s message to Mary; once the first day of the English year' },
  { name: 'Saint John’s Eve · Midsummer', tradition: 'Folk', on: fixed(6, 23), query: 'summer solstice',
    detail: 'Bonfires, herbs gathered for luck and protection, and divinations of love across Europe — Jāņi in Latvia' },
  { name: 'The Assumption', tradition: 'Christian', on: fixed(8, 15), query: 'spiritual awakening',
    detail: 'Mary taken up into heaven; in Europe a day for blessing herbs' },
  { name: 'Michaelmas', tradition: 'Christian', on: fixed(9, 29), query: 'Archangel Michael',
    detail: 'The feast of Saint Michael and All Angels; a quarter day' },
  { name: 'All Hallows’ Eve · Halloween', tradition: 'Folk', on: fixed(10, 31), query: 'samhain',
    detail: 'The eve of All Saints, kept with guising and jack-o’-lanterns' },
  { name: 'All Saints’ Day', tradition: 'Christian', on: fixed(11, 1), query: 'ancestor veneration',
    detail: 'The feast of all the saints, known and unknown' },
  { name: 'All Souls’ Day', tradition: 'Christian', on: fixed(11, 2), query: 'ancestor veneration',
    detail: 'The faithful departed are remembered, with candles on their graves' },
  { name: 'Martinmas', tradition: 'Christian', on: fixed(11, 11), query: 'abundance',
    detail: 'The feast of Saint Martin, with lanterns and the year’s last great feast before winter' },
  { name: 'Saint Nicholas’ Day', tradition: 'Christian', on: fixed(12, 6), query: 'family',
    detail: 'Gifts for children from the bishop of Myra' },
  { name: 'Our Lady of Guadalupe', tradition: 'Mexican', on: fixed(12, 12), query: 'devotion',
    detail: 'The Virgin who appeared at Tepeyac, a hill once sacred to Tonantzin' },
  { name: 'Saint Lucy’s Day', tradition: 'Christian', on: fixed(12, 13), query: 'clarity',
    detail: 'Sankta Lucia, crowned with candles in the longest nights — the old winter solstice' },
  { name: 'Christmas Eve', tradition: 'Christian', on: fixed(12, 24), query: 'family',
    detail: 'The vigil of the Nativity' },
  { name: 'Christmas', tradition: 'Christian', on: fixed(12, 25), query: 'rebirth', days: 12,
    detail: 'The Nativity, and the start of the twelve days to Epiphany' },

  // The Christian year — moveable feasts
  { name: 'Shrove Tuesday · Mardi Gras', tradition: 'Christian', on: fromEaster(-47), query: 'abundance',
    detail: 'The last feast before Lent — Carnival’s height' },
  { name: 'Ash Wednesday', tradition: 'Christian', on: fromEaster(-46), query: 'release',
    detail: 'The first day of Lent: “remember that you are dust”' },
  { name: 'Palm Sunday', tradition: 'Christian', on: fromEaster(-7), query: 'protection',
    detail: 'The entry into Jerusalem; blessed palms are kept against harm for the year' },
  { name: 'Good Friday', tradition: 'Christian', on: fromEaster(-2), query: 'grief',
    detail: 'The Crucifixion' },
  { name: 'Easter', tradition: 'Christian', on: fromEaster(0), query: 'rebirth',
    detail: 'The Resurrection — the Sunday after the first full moon of spring' },
  { name: 'Ascension Day', tradition: 'Christian', on: fromEaster(39), query: 'higher self',
    detail: 'Forty days after Easter' },
  { name: 'Pentecost · Whitsun', tradition: 'Christian', on: fromEaster(49), query: 'spiritual awakening',
    detail: 'The Holy Spirit descends as tongues of fire' },
  { name: 'Orthodox Easter · Pascha', tradition: 'Christian', on: fromOrthodoxEaster(0), query: 'rebirth',
    detail: 'Easter by the Julian reckoning of the Eastern churches' },

  // Rome
  { name: 'Kalends of January', tradition: 'Roman', on: fixed(1, 1), query: 'opening doors',
    detail: 'New Year’s Day, sacred to two-faced Janus, god of doors and beginnings' },
  { name: 'Parentalia', tradition: 'Roman', on: fixed(2, 13), days: 9, query: 'ancestor veneration',
    detail: 'Nine days for the family dead, ending with the Feralia on 21 February' },
  { name: 'Lupercalia', tradition: 'Roman', on: fixed(2, 15), query: 'fertility',
    detail: 'The Luperci ran through Rome striking women for fertility' },
  { name: 'Matronalia', tradition: 'Roman', on: fixed(3, 1), query: 'fertility',
    detail: 'The festival of Juno Lucina, goddess of childbirth, and of the wives of Rome' },
  { name: 'Navigium Isidis', tradition: 'Egyptian', on: fixed(3, 5), query: 'Isis',
    detail: 'The ship of Isis, launched to open the sailing season — as Roman Isis-worship kept it' },
  { name: 'Ides of March', tradition: 'Roman', on: fixed(3, 15), query: 'Zeus',
    detail: 'The Ides were sacred to Jupiter; on these Anna Perenna was feasted' },
  { name: 'Liberalia', tradition: 'Roman', on: fixed(3, 17), query: 'Dionysus',
    detail: 'Liber Pater, the Roman Dionysus; boys took the toga of manhood' },
  { name: 'Quinquatria', tradition: 'Roman', on: fixed(3, 19), days: 5, query: 'Athena',
    detail: 'Five days for Minerva, the Roman Athena, patron of craftspeople' },
  { name: 'Veneralia', tradition: 'Roman', on: fixed(4, 1), query: 'Aphrodite',
    detail: 'Venus Verticordia, the Roman Aphrodite, “turner of hearts”' },
  { name: 'Cerealia', tradition: 'Roman', on: fixed(4, 12), days: 8, query: 'Demeter',
    detail: 'The games of Ceres, the Roman Demeter' },
  { name: 'Floralia', tradition: 'Roman', on: fixed(4, 28), days: 6, query: 'beltane',
    detail: 'Games of Flora, goddess of flowers, to 3 May' },
  { name: 'Lemuria', tradition: 'Roman', on: fixed(5, 9), query: 'banishing',
    detail: 'On 9, 11 and 13 May the head of the house cast black beans at midnight to drive restless spirits out' },
  { name: 'Mercuralia', tradition: 'Roman', on: fixed(5, 15), query: 'Hermes',
    detail: 'Merchants sprinkled their goods with water from Mercury’s spring' },
  { name: 'Vestalia', tradition: 'Roman', on: fixed(6, 7), days: 9, query: 'family',
    detail: 'Vesta’s storehouse opened to the women of Rome, the hearth goddess’s festival' },
  { name: 'Neptunalia', tradition: 'Roman', on: fixed(7, 23), query: 'Poseidon',
    detail: 'Neptune, the Roman Poseidon, honoured in leafy shelters at the height of summer drought' },
  { name: 'Nemoralia', tradition: 'Roman', on: fixed(8, 13), query: 'Artemis',
    detail: 'Diana of the grove, the Roman Artemis: torches carried to her lake at Nemi under the full moon' },
  { name: 'Vulcanalia', tradition: 'Roman', on: fixed(8, 23), query: 'Hephaestus',
    detail: 'Vulcan, the Roman Hephaestus, given fish thrown into the fire against summer blazes' },
  { name: 'Isia', tradition: 'Egyptian', on: fixed(10, 28), days: 7, query: 'Osiris',
    detail: 'Isis seeks and mourns Osiris and rejoices at his finding, to 3 November — as Roman Isis-worship kept it' },
  { name: 'Saturnalia', tradition: 'Roman', on: fixed(12, 17), days: 7, query: 'abundance',
    detail: 'Saturn’s festival of gifts, candles and masters serving their slaves, to 23 December' },
  { name: 'Dies Natalis Solis Invicti', tradition: 'Roman', on: fixed(12, 25), query: 'Ra',
    detail: 'The birthday of the Unconquered Sun, at the winter solstice of the Julian calendar' },

  // Athens, reckoned by the moon
  { name: 'Kronia', tradition: 'Greek', on: attic(1, 12), query: 'abundance',
    detail: '12 Hekatombaion: the harvest feast of Kronos, when slaves dined with their masters' },
  { name: 'Panathenaia', tradition: 'Greek', on: attic(1, 28), query: 'Athena',
    detail: '28 Hekatombaion: Athena’s birthday, when a new robe was brought to her statue' },
  { name: 'Eleusinian Mysteries', tradition: 'Greek', on: attic(3, 15), days: 9, query: 'Persephone',
    detail: '15–23 Boedromion: the initiations of Demeter and Persephone at Eleusis' },
  { name: 'Thesmophoria', tradition: 'Greek', on: attic(4, 11), days: 3, query: 'Demeter',
    detail: '11–13 Pyanepsion: the women’s festival of Demeter Thesmophoros' },
  { name: 'Anthesteria', tradition: 'Greek', on: attic(8, 11), days: 3, query: 'Dionysus',
    detail: '11–13 Anthesterion: the new wine opened for Dionysus, and the dead walk abroad' },
  { name: 'City Dionysia', tradition: 'Greek', on: attic(9, 10), days: 7, query: 'Dionysus',
    detail: 'From 10 Elaphebolion: the tragedies and comedies of Dionysus’ festival' },
  { name: 'Thargelia', tradition: 'Greek', on: attic(11, 6), days: 2, query: 'Apollo',
    detail: '6–7 Thargelion: the birthdays of Artemis and Apollo, and the first fruits' },

  // The North
  { name: 'Þorrablót', tradition: 'Norse', on: weekdayFrom(1, 19, 5), query: 'Thor',
    detail: 'Bóndadagur, first day of the month Þorri in the Icelandic calendar, kept with the old midwinter feast' },
  { name: 'Konudagur · Góublót', tradition: 'Norse', on: weekdayFrom(2, 18, 0), query: 'Frigg',
    detail: 'First day of the month Góa, the women’s day of the Icelandic calendar' },
  { name: 'Sumardagurinn fyrsti', tradition: 'Norse', on: weekdayFrom(4, 19, 4), query: 'renewal',
    detail: 'The first day of summer in the Icelandic calendar — the old sigrblót, the sacrifice for victory' },
  { name: 'Walpurgis Night', tradition: 'Folk', on: fixed(4, 30), query: 'protection',
    detail: 'Bonfires against the witches’ ride on the eve of May' },
  { name: 'Midsommar', tradition: 'Norse', on: weekdayFrom(6, 19, 5), query: 'summer solstice',
    detail: 'Swedish Midsummer Eve, with the maypole and flower crowns' },
  { name: 'Vetrnætur · Winter Nights', tradition: 'Norse', on: weekdayFrom(10, 21, 6), query: 'Freyja',
    detail: 'First day of winter in the Icelandic calendar — the time of the dísablót and álfablót' },

  // The Slavs
  { name: 'Maslenitsa', tradition: 'Slavic', on: fromOrthodoxEaster(-55), days: 7, query: 'renewal',
    detail: 'Butter week, the farewell to winter before Orthodox Lent, ending with the burning of the straw Lady Maslenitsa' },
  { name: 'Kupala Night', tradition: 'Slavic', on: fixed(7, 6), query: 'love',
    detail: 'The midsummer night of the old (Julian) calendar: bonfire leaping, wreaths floated on rivers, the fern flower sought' },

  // Babylon and Persia
  { name: 'Nowruz', tradition: 'Persian', on: marchEquinox, query: 'renewal',
    detail: 'The Iranian New Year, at the spring equinox' },
  { name: 'Akitu', tradition: 'Babylonian', on: nisannu(1), days: 12, query: 'Marduk',
    detail: '1–12 Nisannu, from the first crescent after the spring equinox: the New Year festival of Marduk and Nabu, when the Enuma Elish was recited' },

  // Mexico
  { name: 'Día de los Muertos', tradition: 'Mexican', on: fixed(11, 1), days: 2, query: 'ancestor veneration',
    detail: 'The dead come home to ofrendas of marigolds, candles, bread and their favourite foods' },

  // Africa and the diaspora
  { name: 'Lavagem do Bonfim', tradition: 'Candomblé', on: bonfim, query: 'Obatala',
    detail: 'In Salvador, baianas wash the steps of the Bonfim church with scented water for Oxalá, the Orisha Obatala' },
  { name: 'Festa de Iemanjá', tradition: 'Candomblé', on: fixed(2, 2), query: 'Yemaya',
    detail: 'At Rio Vermelho in Salvador, flowers, perfume and mirrors are carried out to sea for Iemanjá, the Orisha Yemaya' },
  { name: 'Saut-d’Eau', tradition: 'Vodou', on: fixed(7, 16), query: 'love',
    detail: 'Pilgrimage to the waterfall of Ezili Dantor and Our Lady of Mount Carmel in Haiti' },
  { name: 'Fèt Ogou', tradition: 'Vodou', on: fixed(7, 25), query: 'Ogun',
    detail: 'At Plaine-du-Nord, Haiti, Ogou — the Orisha Ogun — is honoured in his mud pool on the feast of Saint James' },
  { name: 'Bois Caïman', tradition: 'Vodou', on: fixed(8, 14), query: 'empowerment',
    detail: 'The 1791 ceremony under Dutty Boukman and the manbo Cécile Fatiman that began the Haitian Revolution' },
  { name: 'Fèt Gede', tradition: 'Vodou', on: fixed(11, 1), days: 2, query: 'death and dying',
    detail: 'The Gede, spirits of the dead led by Bawon Samdi, dance in the cemeteries' },
  { name: 'Kwanzaa', tradition: 'African diaspora', on: fixed(12, 26), days: 7, query: 'family',
    detail: 'Seven days for the seven principles, after the first-fruits harvests of Africa (since 1966)' },
  { name: 'Réveillon de Iemanjá', tradition: 'Candomblé', on: fixed(12, 31), query: 'Yemaya',
    detail: 'On New Year’s Eve, people in white send flowers and candles out to the sea for Iemanjá' },
];

/** The holy days that begin within a month (0-based) of a year. */
export function holidaysIn(year: number, month: number): HolidayOccurrence[] {
  const out: HolidayOccurrence[] = [];
  for (const h of HOLIDAYS) {
    for (const y of [year - 1, year, year + 1]) {
      const date = h.on(y);
      if (!date || date.getFullYear() !== year || date.getMonth() !== month) continue;
      out.push({ date, end: h.days ? addDays(date, h.days - 1) : undefined, holiday: h });
    }
  }
  return out;
}
