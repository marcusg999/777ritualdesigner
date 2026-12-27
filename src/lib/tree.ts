/**
 * The Tree of Life of the Hermetic Qabalah: ten sephiroth (and the hidden
 * Daath) joined by twenty-two paths, one for each letter of the Hebrew
 * alphabet. Attributions follow the Golden Dawn as tabulated in Crowley's
 * 777 (1909): the King scale of color is the sephirah's color in Atziluth,
 * the Queen scale its color in Briah, the one usually painted on the Tree.
 */
import correspondencesData from '@/data/correspondences.json';
import entitiesData from '@/data/entities.json';
import intentsData from '@/data/intents.json';
import type { Correspondence, Entity, Intent } from './types';

export type SephirahId =
  | 'kether' | 'chokmah' | 'binah' | 'daath' | 'chesed' | 'geburah'
  | 'tiphareth' | 'netzach' | 'hod' | 'yesod' | 'malkuth';

export type Pillar = 'Mercy' | 'Severity' | 'Equilibrium';

export interface Sephirah {
  id: SephirahId;
  /** 1–10; Daath, which is not counted, has none. */
  number?: number;
  name: string;
  hebrew: string;
  meaning: string;
  pillar: Pillar;
  /** Where it sits on the diagram (viewBox 0 0 400 760). */
  x: number;
  y: number;
  /** What the sephirah is, in a few sentences. */
  about: string;
  divineName: string;
  archangel?: string;
  choir?: string;
  /** The mundane chakra: the planet or sphere it governs. */
  planet: string;
  /** The planet in the app's records whose workings belong here. */
  planets: string[];
  kingScale: string;
  queenScale: string;
  /** The color drawn on the Tree (Queen scale). */
  fill: string;
  magicalImage: string;
  virtue: string;
  vice?: string;
  experience: string;
  tarot: string;
  body: string;
  stones: string[];
  plants: string[];
  scents: string[];
  animals: string[];
  /** Gods of other pantheons 777 places here. */
  gods: { greek: string[]; roman: string[]; egyptian: string[]; hindu: string[] };
}

export interface Path {
  number: number;
  letter: string;
  glyph: string;
  /** What the letter's name means. */
  meaning: string;
  value: number;
  kind: 'mother' | 'double' | 'simple';
  /** An element, a planet or a sign. */
  attribution: string;
  tarot: string;
  from: SephirahId;
  to: SephirahId;
  kingScale: string;
  fill: string;
  about: string;
}

export const SEPHIROTH: Sephirah[] = [
  {
    id: 'kether', number: 1, name: 'Kether', hebrew: 'כתר', meaning: 'The Crown', pillar: 'Equilibrium', x: 200, y: 50,
    about:
      'The first point of manifestation, pure being before any quality. It is the source of all the rest, so it has no form or image, only the sense of a presence above the head. To reach it is to complete the Great Work.',
    divineName: 'Eheieh — “I am”', archangel: 'Metatron', choir: 'Chayoth ha-Qodesh, the Holy Living Creatures',
    planet: 'Primum Mobile, the first swirlings', planets: ['Neptune', 'Pluto'],
    kingScale: 'Brilliance', queenScale: 'White brilliance', fill: '#f4f1ea',
    magicalImage: 'An ancient bearded king, seen in profile', virtue: 'Attainment; completion of the Great Work',
    experience: 'Union with God', tarot: 'The four Aces', body: 'Above the crown of the head',
    stones: ['Diamond'], plants: ['Almond in flower'], scents: ['Ambergris'], animals: ['God'],
    gods: { greek: ['Zeus', 'Iacchus'], roman: ['Jupiter'], egyptian: ['Ptah', 'Asar un-Nefer'], hindu: ['Parabrahm'] },
  },
  {
    id: 'chokmah', number: 2, name: 'Chokmah', hebrew: 'חכמה', meaning: 'Wisdom', pillar: 'Mercy', x: 330, y: 140,
    about:
      'The first outpouring of force, the Supernal Father, dynamic and unbounded. It has energy but no form yet. Its sphere is the zodiac, the whole wheel of the fixed stars.',
    divineName: 'Yah', archangel: 'Raziel', choir: 'Auphanim, the Wheels',
    planet: 'The zodiac (Masloth)', planets: ['Uranus'],
    kingScale: 'Pure soft blue', queenScale: 'Grey', fill: '#9a9aa3',
    magicalImage: 'A bearded male figure', virtue: 'Devotion',
    experience: 'The vision of God face to face', tarot: 'The four Twos, and the four Kings or Knights', body: 'The left side of the face',
    stones: ['Star ruby', 'Turquoise'], plants: ['Amaranth'], scents: ['Musk'], animals: ['Man'],
    gods: { greek: ['Athena', 'Uranus'], roman: ['Janus'], egyptian: ['Amoun', 'Thoth', 'Nuit'], hindu: ['Shiva', 'Vishnu as the Buddha'] },
  },
  {
    id: 'binah', number: 3, name: 'Binah', hebrew: 'בינה', meaning: 'Understanding', pillar: 'Severity', x: 70, y: 140,
    about:
      'The Supernal Mother, the great sea, who gives Chokmah’s force its first form and limit. To give form is to bring the possibility of ending, so she is both the womb and the grave: Aima, the bright fertile mother, and Ama, the dark sterile one. Her planet is Saturn, and her lesson is time and sorrow.',
    divineName: 'YHVH Elohim', archangel: 'Tzaphkiel', choir: 'Aralim, the Thrones',
    planet: 'Saturn (Shabbathai)', planets: ['Saturn'],
    kingScale: 'Crimson', queenScale: 'Black', fill: '#1d1b22',
    magicalImage: 'A mature woman, a matron', virtue: 'Silence', vice: 'Avarice',
    experience: 'The vision of sorrow', tarot: 'The four Threes, and the four Queens', body: 'The right side of the face',
    stones: ['Star sapphire', 'Pearl'], plants: ['Cypress', 'Opium poppy'], scents: ['Myrrh', 'Civet'], animals: ['Woman'],
    gods: { greek: ['Demeter', 'Rhea', 'Hera', 'Cybele'], roman: ['Juno', 'Cybele', 'Hecate'], egyptian: ['Isis', 'Nephthys'], hindu: ['Bhavani', 'Prana'] },
  },
  {
    id: 'daath', name: 'Daath', hebrew: 'דעת', meaning: 'Knowledge', pillar: 'Equilibrium', x: 200, y: 225,
    about:
      'The hidden sephirah in the Abyss between the Supernals and the seven below. It is not counted among the ten, and no path ends on it. It is where Wisdom and Understanding join in knowledge, and the gulf that the seeker must cross. 777 gives it no correspondences of its own.',
    divineName: '—',
    planet: 'Unassigned in 777; modern tables give it Sirius, Uranus or Pluto', planets: [],
    kingScale: '—', queenScale: '—', fill: '#c9c4d4',
    magicalImage: '—', virtue: '—', experience: '—', tarot: '—', body: 'The throat',
    stones: [], plants: [], scents: [], animals: [],
    gods: { greek: [], roman: [], egyptian: [], hindu: [] },
  },
  {
    id: 'chesed', number: 4, name: 'Chesed', hebrew: 'חסד', meaning: 'Mercy', pillar: 'Mercy', x: 330, y: 295,
    about:
      'The first sephirah below the Abyss: the loving, building and preserving king. Under the abundance of Jupiter, the ideas of the Supernals take a stable, lawful shape.',
    divineName: 'El', archangel: 'Tzadkiel', choir: 'Chashmalim, the Brilliant Ones',
    planet: 'Jupiter (Tzedek)', planets: ['Jupiter'],
    kingScale: 'Deep violet', queenScale: 'Blue', fill: '#3a5fb0',
    magicalImage: 'A mighty crowned and throned king', virtue: 'Obedience', vice: 'Bigotry, hypocrisy, gluttony, tyranny',
    experience: 'The vision of love', tarot: 'The four Fours', body: 'The left arm',
    stones: ['Amethyst', 'Sapphire'], plants: ['Olive', 'Shamrock'], scents: ['Cedar'], animals: ['Unicorn'],
    gods: { greek: ['Poseidon'], roman: ['Jupiter'], egyptian: ['Amoun'], hindu: ['Indra', 'Brahma'] },
  },
  {
    id: 'geburah', number: 5, name: 'Geburah', hebrew: 'גבורה', meaning: 'Severity, Strength', pillar: 'Severity', x: 70, y: 295,
    about:
      'The warrior king, the force that judges and prunes. Under Mars it is courage and the just use of power. It cuts away what Chesed would let grow without check.',
    divineName: 'Elohim Gibor', archangel: 'Kamael', choir: 'Seraphim, the Fiery Serpents',
    planet: 'Mars (Madim)', planets: ['Mars'],
    kingScale: 'Orange', queenScale: 'Scarlet red', fill: '#c8322e',
    magicalImage: 'A mighty warrior in his chariot', virtue: 'Energy, courage', vice: 'Cruelty, destruction',
    experience: 'The vision of power', tarot: 'The four Fives', body: 'The right arm',
    stones: ['Ruby'], plants: ['Oak', 'Nettle'], scents: ['Tobacco'], animals: ['Basilisk'],
    gods: { greek: ['Ares', 'Hades'], roman: ['Mars'], egyptian: ['Horus', 'Nephthys'], hindu: ['Vishnu as Varaha'] },
  },
  {
    id: 'tiphareth', number: 6, name: 'Tiphareth', hebrew: 'תפארת', meaning: 'Beauty', pillar: 'Equilibrium', x: 200, y: 395,
    about:
      'The heart of the Tree, where mercy and severity meet in harmony. Eight paths join here, more than at any other sephirah. It is the sphere of the Sun and of the sacrificed and reborn gods. The Holy Guardian Angel is met here, and the higher self is woken.',
    divineName: 'YHVH Eloah va-Daath', archangel: 'Raphael', choir: 'Malachim, the Kings',
    planet: 'The Sun (Shemesh)', planets: ['Sun'],
    kingScale: 'Clear rose pink', queenScale: 'Yellow (gold)', fill: '#e2b13c',
    magicalImage: 'A majestic king, a child, a sacrificed god', virtue: 'Devotion to the Great Work', vice: 'Pride',
    experience: 'The vision of the harmony of things', tarot: 'The four Sixes, and the four Princes', body: 'The breast',
    stones: ['Topaz', 'Yellow diamond'], plants: ['Acacia', 'Bay', 'Laurel', 'Vine'], scents: ['Olibanum (frankincense)'], animals: ['Lion', 'Child', 'Phoenix'],
    gods: { greek: ['Apollo', 'Adonis', 'Iacchus'], roman: ['Apollo'], egyptian: ['Ra', 'Osiris'], hindu: ['Vishnu (Hari)', 'Rama', 'Krishna'] },
  },
  {
    id: 'netzach', number: 7, name: 'Netzach', hebrew: 'נצח', meaning: 'Victory', pillar: 'Mercy', x: 330, y: 535,
    about:
      'The sphere of Venus: feeling, desire, the arts, and nature’s endless fertility. It is where the One force breaks into the many gods. Here force is felt, but it has not yet been given form by thought.',
    divineName: 'YHVH Tzabaoth — the Lord of Hosts', archangel: 'Haniel', choir: 'Elohim, the Gods',
    planet: 'Venus (Nogah)', planets: ['Venus'],
    kingScale: 'Amber', queenScale: 'Emerald', fill: '#2f9a5c',
    magicalImage: 'A beautiful naked woman', virtue: 'Unselfishness', vice: 'Unchastity, lust',
    experience: 'The vision of beauty triumphant', tarot: 'The four Sevens', body: 'The loins, hips and legs',
    stones: ['Emerald'], plants: ['Rose'], scents: ['Benzoin', 'Rose', 'Red sandalwood'], animals: ['Lynx'],
    gods: { greek: ['Aphrodite', 'Nike'], roman: ['Venus'], egyptian: ['Hathor'], hindu: ['Bhavani'] },
  },
  {
    id: 'hod', number: 8, name: 'Hod', hebrew: 'הוד', meaning: 'Splendour', pillar: 'Severity', x: 70, y: 535,
    about:
      'The sphere of Mercury: intellect, language, number and the forms of ceremonial magic. It gives form to the forces Netzach feels. It is the sphere of the magician’s words and diagrams.',
    divineName: 'Elohim Tzabaoth — the God of Hosts', archangel: 'Michael', choir: 'Beni Elohim, the Sons of God',
    planet: 'Mercury (Kokab)', planets: ['Mercury'],
    kingScale: 'Violet purple', queenScale: 'Orange', fill: '#e07b2a',
    magicalImage: 'A hermaphrodite', virtue: 'Truthfulness', vice: 'Falsehood, dishonesty',
    experience: 'The vision of splendour', tarot: 'The four Eights', body: 'The loins and legs',
    stones: ['Opal', 'Fire opal'], plants: ['Moly'], scents: ['Storax'], animals: ['Hermaphrodite', 'Jackal'],
    gods: { greek: ['Hermes'], roman: ['Mercury'], egyptian: ['Anubis'], hindu: ['Hanuman'] },
  },
  {
    id: 'yesod', number: 9, name: 'Yesod', hebrew: 'יסוד', meaning: 'The Foundation', pillar: 'Equilibrium', x: 200, y: 620,
    about:
      'The sphere of the Moon: the astral light, dreams, the imagination and the etheric pattern behind the physical world. All the forces above are gathered here before they flow into matter. It is the treasure-house of images.',
    divineName: 'Shaddai El Chai — the Almighty Living God', archangel: 'Gabriel', choir: 'Kerubim, the Strong',
    planet: 'The Moon (Levanah)', planets: ['Moon'],
    kingScale: 'Indigo', queenScale: 'Violet', fill: '#7b4fb3',
    magicalImage: 'A beautiful naked man, very strong', virtue: 'Independence', vice: 'Idleness',
    experience: 'The vision of the machinery of the universe', tarot: 'The four Nines', body: 'The genitals',
    stones: ['Quartz'], plants: ['Banyan', 'Mandrake', 'Damiana'], scents: ['Jasmine', 'Ginseng'], animals: ['Elephant'],
    gods: { greek: ['Zeus as the air', 'Artemis of Ephesus'], roman: ['Diana as the Moon'], egyptian: ['Shu'], hindu: ['Ganesha', 'Vishnu as Kurma'] },
  },
  {
    id: 'malkuth', number: 10, name: 'Malkuth', hebrew: 'מלכות', meaning: 'The Kingdom', pillar: 'Equilibrium', x: 200, y: 710,
    about:
      'The physical world, the earth and the body, where every force comes to rest in form. It is the Bride and the Daughter, the Shekhinah, the presence of the divine in matter. Its four colors are the four elements mixed, and every working begins and ends here.',
    divineName: 'Adonai ha-Aretz — Lord of the Earth', archangel: 'Sandalphon', choir: 'Ashim, the Souls of Fire',
    planet: 'The Earth and the four elements (Cholem ha-Yesodoth)', planets: ['Earth'],
    kingScale: 'Yellow', queenScale: 'Citrine, olive, russet and black', fill: 'quartered',
    magicalImage: 'A young woman, crowned and throned', virtue: 'Discrimination', vice: 'Avarice, inertia',
    experience: 'The vision of the Holy Guardian Angel', tarot: 'The four Tens, and the four Princesses', body: 'The feet and the anus',
    stones: ['Rock crystal'], plants: ['Willow', 'Lily', 'Ivy'], scents: ['Dittany of Crete'], animals: ['Sphinx'],
    gods: { greek: ['Persephone', 'Psyche'], roman: ['Ceres'], egyptian: ['Geb', 'Isis and Nephthys, unwed'], hindu: ['Lakshmi'] },
  },
];

const ELEMENT_ABOUT: Record<string, string> = {
  Air: 'One of the three mother letters, Aleph, Mem and Shin, from which the Sefer Yetzirah says the world was made.',
  Water: 'One of the three mother letters, Aleph, Mem and Shin, from which the Sefer Yetzirah says the world was made.',
  Fire: 'One of the three mother letters, Aleph, Mem and Shin, from which the Sefer Yetzirah says the world was made.',
};

export const PATHS: Path[] = [
  { number: 11, letter: 'Aleph', glyph: 'א', meaning: 'Ox', value: 1, kind: 'mother', attribution: 'Air', tarot: '0 · The Fool', from: 'kether', to: 'chokmah', kingScale: 'Bright pale yellow', fill: '#f2e7a6',
    about: 'The first breath of the Crown flows out as the force of Wisdom. This is the Fool’s path of divine innocence and the leap into the unknown. Aleph is silent, the breath before speech.' },
  { number: 12, letter: 'Beth', glyph: 'ב', meaning: 'House', value: 2, kind: 'double', attribution: 'Mercury', tarot: 'I · The Magician', from: 'kether', to: 'binah', kingScale: 'Yellow', fill: '#f1cf3b',
    about: 'The Crown speaks the Word that Understanding will give form to. It is the Magician’s path of will and its instruments, and the House is the first enclosure of the One.' },
  { number: 13, letter: 'Gimel', glyph: 'ג', meaning: 'Camel', value: 3, kind: 'double', attribution: 'Moon', tarot: 'II · The High Priestess', from: 'kether', to: 'tiphareth', kingScale: 'Blue', fill: '#3b6fd1',
    about: 'The longest path, straight down across the Abyss from the Crown to the heart. It is the High Priestess’s path of intuition and hidden knowledge. The Camel carries its water across the desert.' },
  { number: 14, letter: 'Daleth', glyph: 'ד', meaning: 'Door', value: 4, kind: 'double', attribution: 'Venus', tarot: 'III · The Empress', from: 'chokmah', to: 'binah', kingScale: 'Emerald green', fill: '#2f9a5c',
    about: 'The union of the Supernal Father and Mother, and the door through which all life is born. It is the Empress’s path of love, fertility and nature.' },
  { number: 15, letter: 'Heh', glyph: 'ה', meaning: 'Window', value: 5, kind: 'simple', attribution: 'Aries', tarot: 'IV · The Emperor', from: 'chokmah', to: 'tiphareth', kingScale: 'Scarlet', fill: '#d0312d',
    about: 'Wisdom’s force comes down to rule the heart. It is the Emperor’s path of authority, order and the first spring of the zodiac. Crowley later swapped it with Tzaddi and gave Heh to the Star.' },
  { number: 16, letter: 'Vav', glyph: 'ו', meaning: 'Nail', value: 6, kind: 'simple', attribution: 'Taurus', tarot: 'V · The Hierophant', from: 'chokmah', to: 'chesed', kingScale: 'Red orange', fill: '#e2582a',
    about: 'The nail that joins Wisdom to Mercy. It is the Hierophant’s path of revelation, teaching and tradition, which pass the mysteries down.' },
  { number: 17, letter: 'Zayin', glyph: 'ז', meaning: 'Sword', value: 7, kind: 'simple', attribution: 'Gemini', tarot: 'VI · The Lovers', from: 'binah', to: 'tiphareth', kingScale: 'Orange', fill: '#ee8a2a',
    about: 'Understanding joins the heart. It is the Lovers’ path of choice and inspired union. The Sword both divides and decides.' },
  { number: 18, letter: 'Cheth', glyph: 'ח', meaning: 'Fence, enclosure', value: 8, kind: 'simple', attribution: 'Cancer', tarot: 'VII · The Chariot', from: 'binah', to: 'geburah', kingScale: 'Amber', fill: '#e0a13a',
    about: 'The Great Mother’s protection carried into Severity. It is the Chariot’s path, the vessel that holds the divine and carries it into battle.' },
  { number: 19, letter: 'Teth', glyph: 'ט', meaning: 'Serpent', value: 9, kind: 'simple', attribution: 'Leo', tarot: 'VIII · Strength', from: 'chesed', to: 'geburah', kingScale: 'Greenish yellow', fill: '#c8d23a',
    about: 'The path that balances Mercy and Severity across the Tree. It is Strength’s path, the lion tamed by love and the serpent-force mastered.' },
  { number: 20, letter: 'Yod', glyph: 'י', meaning: 'Hand', value: 10, kind: 'simple', attribution: 'Virgo', tarot: 'IX · The Hermit', from: 'chesed', to: 'tiphareth', kingScale: 'Yellowish green', fill: '#9cc63c',
    about: 'Mercy comes down to the heart. It is the Hermit’s path of solitary wisdom, a lamp held up for others. Yod, the smallest letter, is the seed from which every other letter is drawn.' },
  { number: 21, letter: 'Kaph', glyph: 'כ', meaning: 'Palm of the hand', value: 20, kind: 'double', attribution: 'Jupiter', tarot: 'X · The Wheel of Fortune', from: 'chesed', to: 'netzach', kingScale: 'Violet', fill: '#7d4ab8',
    about: 'Jupiter’s abundance flows down into Venus. It is the Wheel’s path of cycles, fortune and karma, the turning of the open hand.' },
  { number: 22, letter: 'Lamed', glyph: 'ל', meaning: 'Ox-goad', value: 30, kind: 'simple', attribution: 'Libra', tarot: 'XI · Justice', from: 'geburah', to: 'tiphareth', kingScale: 'Emerald green', fill: '#2f9a5c',
    about: 'Severity is weighed in the heart. It is Justice’s path of balance, karma and adjustment. The goad drives the ox, Aleph, along the right furrow.' },
  { number: 23, letter: 'Mem', glyph: 'מ', meaning: 'Water', value: 40, kind: 'mother', attribution: 'Water', tarot: 'XII · The Hanged Man', from: 'geburah', to: 'hod', kingScale: 'Deep blue', fill: '#24489a',
    about: 'Severity comes down into the mind. It is the Hanged Man’s path of surrender and sacrifice, the world seen upside down. Mem is the waters of baptism.' },
  { number: 24, letter: 'Nun', glyph: 'נ', meaning: 'Fish', value: 50, kind: 'simple', attribution: 'Scorpio', tarot: 'XIII · Death', from: 'tiphareth', to: 'netzach', kingScale: 'Green blue', fill: '#2a8c8c',
    about: 'The heart passes into feeling and nature. It is Death’s path of transformation, decay and rebirth. The fish lives in the depths.' },
  { number: 25, letter: 'Samekh', glyph: 'ס', meaning: 'Prop, support', value: 60, kind: 'simple', attribution: 'Sagittarius', tarot: 'XIV · Temperance', from: 'tiphareth', to: 'yesod', kingScale: 'Blue', fill: '#3b6fd1',
    about: 'The central path from the moon to the sun. It is Temperance’s path of alchemy, mixing fire and water, and the arrow shot straight up to the higher self.' },
  { number: 26, letter: 'Ayin', glyph: 'ע', meaning: 'Eye', value: 70, kind: 'simple', attribution: 'Capricorn', tarot: 'XV · The Devil', from: 'tiphareth', to: 'hod', kingScale: 'Indigo', fill: '#3d3a8c',
    about: 'The heart meets the mind’s illusions. It is the Devil’s path of bondage to matter, and of the laughter that frees one from it. The Eye learns to see through appearances.' },
  { number: 27, letter: 'Peh', glyph: 'פ', meaning: 'Mouth', value: 80, kind: 'double', attribution: 'Mars', tarot: 'XVI · The Tower', from: 'netzach', to: 'hod', kingScale: 'Scarlet', fill: '#d0312d',
    about: 'The lowest crossbar, joining feeling and thought. It is the Tower’s path of sudden overthrow and the lightning flash of awakening. The Mouth speaks the word that breaks.' },
  { number: 28, letter: 'Tzaddi', glyph: 'צ', meaning: 'Fish-hook', value: 90, kind: 'simple', attribution: 'Aquarius', tarot: 'XVII · The Star', from: 'netzach', to: 'yesod', kingScale: 'Violet', fill: '#7d4ab8',
    about: 'Victory comes down into the Foundation. It is the Star’s path of hope, meditation and renewal, the waters poured out under the stars. Crowley later gave Tzaddi to the Emperor and the Star to Heh.' },
  { number: 29, letter: 'Qoph', glyph: 'ק', meaning: 'Back of the head', value: 100, kind: 'simple', attribution: 'Pisces', tarot: 'XVIII · The Moon', from: 'netzach', to: 'malkuth', kingScale: 'Crimson (ultra violet)', fill: '#a3284f',
    about: 'Nature’s forces rise up from the body. It is the Moon’s path of instinct, dreams and illusion, the ancient brain at the back of the head.' },
  { number: 30, letter: 'Resh', glyph: 'ר', meaning: 'Head', value: 200, kind: 'double', attribution: 'Sun', tarot: 'XIX · The Sun', from: 'hod', to: 'yesod', kingScale: 'Orange', fill: '#ee8a2a',
    about: 'The mind lights the Foundation. It is the Sun’s path of clarity, joy and the conscious mind, the head facing the light.' },
  { number: 31, letter: 'Shin', glyph: 'ש', meaning: 'Tooth', value: 300, kind: 'mother', attribution: 'Fire', tarot: 'XX · Judgement', from: 'hod', to: 'malkuth', kingScale: 'Glowing orange scarlet', fill: '#e2482a',
    about: 'Fire rises out of the earth into the mind. It is Judgement’s path of awakening and resurrection. Shin, the fire of spirit, written into YHVH makes Yeheshuah.' },
  { number: 32, letter: 'Tav', glyph: 'ת', meaning: 'Cross, mark', value: 400, kind: 'double', attribution: 'Saturn', tarot: 'XXI · The World', from: 'yesod', to: 'malkuth', kingScale: 'Indigo', fill: '#3d3a8c',
    about: 'The first path to walk, from the physical world into the astral. It is the Universe’s path, where the whole Tree is complete in the dancer at its foot. Tav, the last letter, is the seal on creation.' },
];

for (const p of PATHS) if (ELEMENT_ABOUT[p.attribution]) p.about += ` ${ELEMENT_ABOUT[p.attribution]}`;

export const sephirah = (id: SephirahId) => SEPHIROTH.find((s) => s.id === id)!;

/** The paths that meet at a sephirah. */
export const pathsOf = (id: SephirahId) => PATHS.filter((p) => p.from === id || p.to === id);

// ─── The app's own records on the Tree ─────────────────────────────────────

const PLANET_SEPHIRAH: Record<string, SephirahId> = {};
for (const s of SEPHIROTH) for (const p of s.planets) PLANET_SEPHIRAH[p] = s.id;

const SEPHIRAH_BY_NAME = new Map(SEPHIROTH.map((s) => [s.name.toLowerCase(), s.id]));

/**
 * Where a record's sphere ("Venus", "Mars / Geburah", "Chokmah") falls on the
 * Tree: a sephirah named outright, or else its planet's.
 */
export function sephirahOfSphere(sphere?: string): SephirahId | undefined {
  if (!sphere) return undefined;
  const parts = sphere.split('/').map((p) => p.trim());
  for (const p of parts) {
    const named = SEPHIRAH_BY_NAME.get(p.toLowerCase());
    if (named) return named;
  }
  for (const p of parts) if (PLANET_SEPHIRAH[p]) return PLANET_SEPHIRAH[p];
  return undefined;
}

/** Which sphere a sign belongs to, through its ruler — for the zodiac paths. */
export const SIGN_DATES: Record<string, string> = {
  Aries: '21 March – 19 April', Taurus: '20 April – 20 May', Gemini: '21 May – 20 June', Cancer: '21 June – 22 July',
  Leo: '23 July – 22 August', Virgo: '23 August – 22 September', Libra: '23 September – 22 October',
  Scorpio: '23 October – 21 November', Sagittarius: '22 November – 21 December', Capricorn: '22 December – 19 January',
  Aquarius: '20 January – 18 February', Pisces: '19 February – 20 March',
};

const entities = entitiesData as Entity[];
const intents = intentsData as Intent[];
const intentRecords = (correspondencesData as Correspondence[]).filter((c) => c.intentId);

/** The deities, spirits and archetypes of the app whose sphere is this sephirah, by tradition. */
export function entitiesOn(id: SephirahId): Map<string, Entity[]> {
  const out = new Map<string, Entity[]>();
  for (const e of entities) {
    if (sephirahOfSphere(e.sphere) !== id) continue;
    if (!out.has(e.tradition)) out.set(e.tradition, []);
    out.get(e.tradition)!.push(e);
  }
  return out;
}

/** The intents whose planet belongs to a planet or sephirah. */
export function intentsOfPlanet(planets: string[]): Intent[] {
  const ids = new Set(intentRecords.filter((c) => c.planet && planets.includes(c.planet)).map((c) => c.intentId));
  return intents.filter((i) => ids.has(i.id));
}

/** The intents of an element, for the mother-letter paths. */
export function intentsOfElement(element: string): Intent[] {
  const ids = new Set(intentRecords.filter((c) => c.element === element).map((c) => c.intentId));
  return intents.filter((i) => ids.has(i.id));
}

/** The figure the app has a record for that a name in 777's lists names ("Artemis of Ephesus" → Artemis). */
export function entityNamed(name: string): Entity | undefined {
  const words = name.toLowerCase();
  const names = (e: Entity) => [e.name, ...(e.aliases ?? [])].map((n) => n.toLowerCase());
  return (
    entities.find((e) => names(e).includes(words)) ??
    entities.find((e) => names(e).some((n) => new RegExp(`(^|\\s)${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(words)))
  );
}

/**
 * A name from 777's lists, split into the figures it names, each with the
 * app's record where there is one: "Isis and Nephthys, unwed" → Isis, " and ",
 * Nephthys, ", ", "unwed". Separators and unmatched words come back as text.
 */
export function namedParts(name: string): Array<{ text: string; entity?: Entity }> {
  const whole = entityNamed(name);
  if (whole && !/ and |, /.test(name)) return [{ text: name, entity: whole }];
  return name
    .split(/( and |, )/)
    .filter(Boolean)
    .map((text) => (text === ' and ' || text === ', ' ? { text } : { text, entity: entityNamed(text) }));
}

export type GodColumn = keyof Sephirah['gods'];
export const GOD_COLUMNS: Record<GodColumn, string> = { greek: 'Greek', roman: 'Roman', egyptian: 'Egyptian', hindu: 'Hindu' };

export interface TreePlace {
  /** The sephirah or path, as a reader would name it: "Binah", "The 15th path, Heh". */
  place: string;
  /** The Tree, opened at that place. */
  href: string;
  /** What it is there: "Greek gods in 777", "Archangel of Aries"… */
  role: string;
  /** The name as 777 gives it, e.g. "Artemis of Ephesus". */
  as: string;
}

/**
 * The archangel and angel of each path's sign, planet or element, from the
 * Golden Dawn's tables in 777. Signs: the archangels of the signs and the
 * "lesser assistant angels". Planets: the archangel of the sephirah the planet
 * rules, and the angel of its day from the Heptameron. Elements: the archangel
 * of the quarter, and the Golden Dawn's angel of the element.
 */
export const PATH_ANGELS: Record<string, { archangel: string; angel: string }> = {
  Air: { archangel: 'Raphael', angel: 'Chassan' },
  Water: { archangel: 'Gabriel', angel: 'Taliahad' },
  Fire: { archangel: 'Michael', angel: 'Aral' },
  Saturn: { archangel: 'Tzaphkiel', angel: 'Cassiel' },
  Jupiter: { archangel: 'Tzadkiel', angel: 'Sachiel' },
  Mars: { archangel: 'Kamael', angel: 'Samael' },
  Sun: { archangel: 'Raphael', angel: 'Michael' },
  Venus: { archangel: 'Haniel', angel: 'Anael' },
  Mercury: { archangel: 'Michael', angel: 'Raphael' },
  Moon: { archangel: 'Gabriel', angel: 'Gabriel' },
  Aries: { archangel: 'Malchidiel', angel: 'Sharhiel' },
  Taurus: { archangel: 'Asmodel', angel: 'Araziel' },
  Gemini: { archangel: 'Ambriel', angel: 'Saraiel' },
  Cancer: { archangel: 'Muriel', angel: 'Pakiel' },
  Leo: { archangel: 'Verchiel', angel: 'Sharatiel' },
  Virgo: { archangel: 'Hamaliel', angel: 'Shelathiel' },
  Libra: { archangel: 'Zuriel', angel: 'Chedeqiel' },
  Scorpio: { archangel: 'Barchiel', angel: 'Saitziel' },
  Sagittarius: { archangel: 'Advachiel', angel: 'Saritiel' },
  Capricorn: { archangel: 'Hanael', angel: 'Semaqiel' },
  Aquarius: { archangel: 'Cambriel', angel: 'Tzakmaqiel' },
  Pisces: { archangel: 'Amnitziel', angel: 'Vakabiel' },
};

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** A path's archangel and angel, with their Library entries. */
export function angelsOfPath(p: Path) {
  const { archangel, angel } = PATH_ANGELS[p.attribution];
  return {
    archangel,
    angel,
    archangelEntity: entityNamed(`Archangel ${archangel}`),
    angelEntity: entityNamed(angel) ?? entityNamed(`Archangel ${angel}`),
  };
}

let placesIndex: Map<string, TreePlace[]> | undefined;

/** Every place on the Tree whose 777 lists name this figure. Worked out once, on first use. */
export function treePlacesOf(entityId: string): TreePlace[] {
  if (!placesIndex) {
    const index = new Map<string, TreePlace[]>();
    const add = (id: string, place: TreePlace) => {
      const list = index.get(id) ?? [];
      // One line per place and list, even if a name mentions the figure twice.
      if (!list.some((p) => p.href === place.href && p.role === place.role)) list.push(place);
      index.set(id, list);
    };
    for (const s of SEPHIROTH) {
      const at = { place: s.name, href: `/tree/?sephirah=${s.id}` };
      const angel = s.archangel && entityNamed(`Archangel ${s.archangel}`);
      if (angel) add(angel.id, { ...at, role: 'Archangel in 777', as: s.archangel! });
      for (const column of Object.keys(GOD_COLUMNS) as GodColumn[]) {
        for (const name of s.gods[column]) {
          for (const part of namedParts(name)) {
            if (part.entity) add(part.entity.id, { ...at, role: `${GOD_COLUMNS[column]} gods in 777`, as: name });
          }
        }
      }
    }
    for (const p of PATHS) {
      const angels = angelsOfPath(p);
      const at = { place: `The ${ordinal(p.number)} path, ${p.letter}`, href: `/tree/?path=${p.number}` };
      const of = p.attribution === 'Sun' || p.attribution === 'Moon' ? `the ${p.attribution}` : p.attribution;
      const both = angels.archangel === angels.angel;
      if (angels.archangelEntity) add(angels.archangelEntity.id, { ...at, role: `${both ? 'Archangel and angel' : 'Archangel'} of ${of}`, as: angels.archangel });
      if (angels.angelEntity && !both) add(angels.angelEntity.id, { ...at, role: `Angel of ${of}`, as: angels.angel });
    }
    placesIndex = index;
  }
  return placesIndex.get(entityId) ?? [];
}

export const PLANET_DAY: Record<string, string> = {
  Sun: 'Sunday', Moon: 'Monday', Mars: 'Tuesday', Mercury: 'Wednesday', Jupiter: 'Thursday', Venus: 'Friday', Saturn: 'Saturday',
};
