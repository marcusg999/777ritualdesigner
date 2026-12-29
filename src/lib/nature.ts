/**
 * Personality in the birth chart, as Jyotish reads it: the rising sign (the
 * body, manner and how one meets the world), the Moon's sign (the heart and
 * mind), the birth star and its gana (temperament), the balance of elements
 * and modes among the grahas, the grahas in the first house, and where the
 * lord of the first house leads the life.
 *
 * The portraits summarise the traditional descriptions (after Varahamihira's
 * Brihat Jataka and Brihat Samhita, and later compilations) in plain words:
 * tendencies the chart shows, each with its gift and its shadow, not verdicts.
 */
import type { Graha, Rashi } from './jyotish';
import { BHAVAS, lordOfHouse, type BirthChart } from './birthchart';

/** Each sign's character: its gifts, and the shadow of those gifts. */
export const RASHI_NATURE: Record<string, { gifts: string; shadow: string }> = {
  mesha: {
    gifts: 'bold, quick and pioneering; frank, energetic, eager to lead and to begin',
    shadow: 'impatience, a quick temper and a habit of starting more than is finished',
  },
  vrishabha: {
    gifts: 'steady, patient and loyal; sensual, fond of comfort, beauty, good food and music; builds slowly and keeps what is built',
    shadow: 'stubbornness, possessiveness and resistance to change',
  },
  mithuna: {
    gifts: 'curious, witty and quick; a talker, learner and go-between, skilled with words and hands, youthful at any age',
    shadow: 'restlessness, scattered attention and changing one’s mind',
  },
  karka: {
    gifts: 'caring, protective and deeply feeling; devoted to home, family and the past; intuitive, with a long memory',
    shadow: 'moodiness, touchiness and holding on to hurts',
  },
  simha: {
    gifts: 'generous, proud and warm-hearted; dignified, born to lead and to be seen; loyal to those in their care',
    shadow: 'pride, a need for admiration and difficulty taking second place',
  },
  kanya: {
    gifts: 'discerning, modest and precise; practical, helpful and studious, with a gift for detail, craft and healing',
    shadow: 'worry, self-criticism and finding fault',
  },
  tula: {
    gifts: 'gracious, fair and sociable; a lover of harmony, art and partnership; a diplomat and a trader',
    shadow: 'indecision and leaning on others’ approval',
  },
  vrischika: {
    gifts: 'intense, private and resolute; perceptive, drawn to hidden things and to healing; endures what would break others',
    shadow: 'suspicion, secrecy and a long memory for wrongs',
  },
  dhanu: {
    gifts: 'principled, optimistic and outspoken; a seeker of truth through teachers, travel and faith; generous and honest',
    shadow: 'bluntness, preaching and promising more than can be given',
  },
  makara: {
    gifts: 'disciplined, ambitious and practical; patient and dutiful, rising slowly through work; ripens with age',
    shadow: 'coldness, over-caution and putting duty before joy',
  },
  kumbha: {
    gifts: 'independent, humane and thoughtful; a reformer and friend to many, drawn to ideas, science and causes',
    shadow: 'detachment, contrariness and distance in close bonds',
  },
  meena: {
    gifts: 'compassionate, imaginative and devoted; spiritual and artistic, easily moved by others’ feelings',
    shadow: 'escapism, vagueness and being too easily led',
  },
};

/** The character of those born under each nakshatra. */
export const NAKSHATRA_NATURE: Record<string, string> = {
  ashwini: 'quick, lively and helpful, with a healer’s instinct; eager to start, to rescue and to move; can be hasty',
  bharani: 'strong-willed, passionate and responsible; bears heavy loads and great changes; can swing to extremes',
  krittika: 'sharp, honest and determined; cuts to the truth and protects their own; can be fiery and critical',
  rohini: 'charming, artistic and sensual; loves beauty, comfort and growing things; can be possessive',
  mrigashira: 'curious, gentle and searching; always seeking, reading and exploring; can be restless and doubting',
  ardra: 'intense, intelligent and probing; grows through storms and upheaval; can be stormy and blunt',
  punarvasu: 'kind, hopeful and generous; resilient, returning to the good after every loss; content with little',
  pushya: 'nourishing, devoted and dutiful; a natural counsellor and protector, faithful to tradition; can be rigid',
  ashlesha: 'perceptive, subtle and persuasive; reads people deeply, with a strong will; can be secretive or controlling',
  magha: 'dignified, proud and devoted to lineage; a natural authority who honours the ancestors; can be imperious',
  'purva-phalguni': 'warm, creative and pleasure-loving; generous, sociable and drawn to art and romance; can be indulgent',
  'uttara-phalguni': 'reliable, generous and fair; a loyal friend and partner who keeps promises and helps others',
  hasta: 'skilful, clever and industrious; good with the hands, practical and witty; can be restless or calculating',
  chitra: 'creative, stylish and brilliant; a maker of beautiful forms, charismatic; can be proud of appearance',
  swati: 'independent, adaptable and courteous; a good trader and diplomat who bends without breaking; can be indecisive',
  vishakha: 'driven, focused and ambitious; pursues one aim to the end and wins it; can be impatient or jealous',
  anuradha: 'devoted, friendly and disciplined; builds lasting friendships and succeeds far from home; steady in love',
  jyeshtha: 'protective, capable and senior in spirit; takes charge and shields others; can be proud or secretive',
  mula: 'searching and fearless; goes to the root of things and tears down to rebuild; can be restless or destructive',
  'purva-ashadha': 'confident, persuasive and proud; refreshes and purifies, and is hard to defeat; can be stubborn',
  'uttara-ashadha': 'principled, patient and responsible; wins lasting, honest victories and leads by example',
  shravana: 'attentive, learned and wise; a listener and teacher who carries tradition; can be rigid or reserved',
  dhanishta: 'musical, generous and prosperous; rhythmic, sociable and ambitious; can be proud or acquisitive',
  shatabhisha: 'independent, secretive and philosophical; a healer and truth-seeker drawn to solitude and mysteries',
  'purva-bhadrapada': 'idealistic, intense and passionate; capable of great sacrifice for a cause; can be extreme or anxious',
  'uttara-bhadrapada': 'wise, calm and self-controlled; deep, kind and spiritually inclined, with great reserves',
  revati: 'gentle, kind and nurturing; a guide and protector of the weak, imaginative and devoted; can be too trusting',
};

export type Gana = 'deva' | 'manushya' | 'rakshasa';

/** The gana (temperament) of each nakshatra, as the marriage-matching texts give them. */
export const GANA_OF: Record<string, Gana> = {
  ashwini: 'deva', mrigashira: 'deva', punarvasu: 'deva', pushya: 'deva', hasta: 'deva',
  swati: 'deva', anuradha: 'deva', shravana: 'deva', revati: 'deva',
  bharani: 'manushya', rohini: 'manushya', ardra: 'manushya', 'purva-phalguni': 'manushya',
  'uttara-phalguni': 'manushya', 'purva-ashadha': 'manushya', 'uttara-ashadha': 'manushya',
  'purva-bhadrapada': 'manushya', 'uttara-bhadrapada': 'manushya',
  krittika: 'rakshasa', ashlesha: 'rakshasa', magha: 'rakshasa', chitra: 'rakshasa', vishakha: 'rakshasa',
  jyeshtha: 'rakshasa', mula: 'rakshasa', dhanishta: 'rakshasa', shatabhisha: 'rakshasa',
};

export const GANA: Record<Gana, { name: string; meaning: string }> = {
  deva: { name: 'Deva gana — divine', meaning: 'gentle, generous and principled; inclined to kindness and to the spiritual' },
  manushya: { name: 'Manushya gana — human', meaning: 'balanced and worldly; ambitious and sociable, mixing the gentle and the fierce' },
  rakshasa: { name: 'Rakshasa gana — fierce', meaning: 'strong-willed, independent and intense; a fighter, protective and hard to deceive' },
};

const ELEMENT: Record<Rashi['element'], string> = {
  Fire: 'fire (drive, courage and enthusiasm)',
  Earth: 'earth (practicality, patience and endurance)',
  Air: 'air (thought, speech and relationship)',
  Water: 'water (feeling, intuition and devotion)',
};
const MODALITY: Record<Rashi['modality'], string> = {
  Movable: 'movable signs (initiative and a love of change)',
  Fixed: 'fixed signs (persistence, loyalty and resistance to change)',
  Dual: 'dual signs (adaptability and many interests)',
};

/** What each graha in the first house adds to the self. */
export const FIRST_HOUSE: Record<Graha, string> = {
  Sun: 'dignity, will and a commanding presence; pride to watch',
  Moon: 'sensitivity, charm and a changeable, caring nature',
  Mars: 'courage, energy and a fighting spirit; impatience to watch',
  Mercury: 'wit, youthfulness and a gift for words',
  Jupiter: 'wisdom, generosity and faith; a natural counsellor',
  Venus: 'grace, charm and a love of beauty and pleasure',
  Saturn: 'seriousness, endurance and reserve; a slow, sure strength',
  Rahu: 'ambition, originality and restlessness; an unconventional path',
  Ketu: 'detachment, intuition and an otherworldly air',
};

export interface Nature {
  /** Without a birth time there is no rising sign. */
  lagna?: { rashi: Rashi; gifts: string; shadow: string };
  moon: { rashi: Rashi; gifts: string; shadow: string };
  star: { name: string; nature: string; gana: { name: string; meaning: string } };
  /** The elements and modes most held by the seven visible grahas and the lagna. */
  element: string[];
  modality: string[];
  firstHouse: Array<{ graha: Graha; adds: string }>;
  /** The lord of the first house, and the house whose matters it leads the life toward. */
  ruler?: { graha: Graha; house: number; toward: string };
}

const mostHeld = <K extends string>(keys: K[]): K[] => {
  const count = new Map<K, number>();
  for (const k of keys) count.set(k, (count.get(k) ?? 0) + 1);
  const top = Math.max(...count.values());
  return [...count].filter(([, n]) => n === top).map(([k]) => k);
};

export function natureOf(chart: BirthChart): Nature {
  // The seven visible grahas, and the lagna when known; the nodes are shadows and are left out of the balance.
  const signs = [
    ...chart.grahas.filter((g) => g.graha !== 'Rahu' && g.graha !== 'Ketu').map((g) => g.rashi),
    ...(chart.lagna ? [chart.lagna.rashi] : []),
  ];
  const star = chart.moon.nakshatra;
  const ruler = chart.lagna ? chart.grahas.find((g) => g.graha === lordOfHouse(chart, 1))! : undefined;
  return {
    lagna: chart.lagna ? { rashi: chart.lagna.rashi, ...RASHI_NATURE[chart.lagna.rashi.id] } : undefined,
    moon: { rashi: chart.moon.rashi, ...RASHI_NATURE[chart.moon.rashi.id] },
    star: { name: star.name, nature: NAKSHATRA_NATURE[star.id], gana: GANA[GANA_OF[star.id]] },
    element: mostHeld(signs.map((r) => r.element)).map((e) => ELEMENT[e]),
    modality: mostHeld(signs.map((r) => r.modality)).map((m) => MODALITY[m]),
    // Without a birth time the houses are counted from the Moon, and the Moon's own sign is not the self's house.
    firstHouse: chart.lagna
      ? chart.grahas.filter((g) => g.house === 1).map((g) => ({ graha: g.graha, adds: FIRST_HOUSE[g.graha] }))
      : [],
    ruler: ruler && {
      graha: ruler.graha,
      house: ruler.house,
      toward: BHAVAS[ruler.house - 1].governs,
    },
  };
}
