/**
 * The twenty-two trumps of the tarot, one on each path of the Tree. Titles
 * are the Golden Dawn's, from Book T; the imagery is that of the
 * Rider–Waite–Smith deck (1909), drawn by Pamela Colman Smith to the Golden
 * Dawn's scheme; the meanings are the usual divinatory ones, after A. E.
 * Waite's Pictorial Key to the Tarot.
 */

export interface Trump {
  /** The path it lies on (11–32). */
  path: number;
  numeral: string;
  name: string;
  /** The Golden Dawn's esoteric title. */
  title: string;
  imagery: string;
  upright: string[];
  reversed: string[];
}

export const TRUMPS: Trump[] = [
  { path: 11, numeral: '0', name: 'The Fool', title: 'The Spirit of Æthyr',
    imagery: 'A young traveller steps to a cliff’s edge under a white sun, a white rose in one hand, a bundle on his staff and a small dog at his heels.',
    upright: ['Beginnings', 'Innocence', 'Spontaneity', 'A leap of faith'], reversed: ['Recklessness', 'Folly', 'Hesitation', 'Risk ignored'] },
  { path: 12, numeral: 'I', name: 'The Magician', title: 'The Magus of Power',
    imagery: 'A figure raises a wand to heaven and points to the earth, the cup, sword, wand and pentacle on the table before him, the lemniscate over his head.',
    upright: ['Will', 'Skill', 'Manifestation', 'Resourcefulness'], reversed: ['Manipulation', 'Untapped talent', 'Trickery', 'Scattered will'] },
  { path: 13, numeral: 'II', name: 'The High Priestess', title: 'The Priestess of the Silver Star',
    imagery: 'A priestess sits between the black and white pillars Boaz and Jachin, a scroll marked TORA in her lap and a crescent moon at her feet.',
    upright: ['Intuition', 'Hidden knowledge', 'Mystery', 'The inner voice'], reversed: ['Secrets kept', 'Withdrawal', 'Intuition ignored', 'Surface knowledge'] },
  { path: 14, numeral: 'III', name: 'The Empress', title: 'The Daughter of the Mighty Ones',
    imagery: 'A crowned woman rests on cushions in a ripening cornfield by a waterfall, a heart-shaped shield bearing the sign of Venus beside her.',
    upright: ['Fertility', 'Abundance', 'Nurture', 'Sensual beauty'], reversed: ['Creative block', 'Dependence', 'Smothering', 'Neglect of self'] },
  { path: 15, numeral: 'IV', name: 'The Emperor', title: 'Son of the Morning, Chief among the Mighty',
    imagery: 'A bearded king in armour sits on a stone throne carved with rams’ heads, an ankh sceptre in his hand, before barren mountains.',
    upright: ['Authority', 'Structure', 'Order', 'Protection'], reversed: ['Tyranny', 'Rigidity', 'Domination', 'Lack of discipline'] },
  { path: 16, numeral: 'V', name: 'The Hierophant', title: 'The Magus of the Eternal',
    imagery: 'A pontiff in a triple crown raises his hand in blessing between two pillars, two crossed keys at his feet and two tonsured ministers kneeling before him.',
    upright: ['Tradition', 'Teaching', 'Spiritual guidance', 'Initiation'], reversed: ['Dogma', 'Rebellion', 'Unorthodoxy', 'Hollow ritual'] },
  { path: 17, numeral: 'VI', name: 'The Lovers', title: 'The Children of the Voice; the Oracle of the Mighty Gods',
    imagery: 'A naked man and woman stand beneath an angel in the sun, the tree of flames behind him and the tree of knowledge, with its serpent, behind her.',
    upright: ['Love', 'Union', 'Choice', 'Harmony of values'], reversed: ['Disharmony', 'Imbalance', 'A wrong choice', 'Misaligned values'] },
  { path: 18, numeral: 'VII', name: 'The Chariot', title: 'The Child of the Powers of the Waters, the Lord of the Triumph of Light',
    imagery: 'An armoured prince stands in a starry-canopied chariot drawn by two sphinxes, one black and one white, a walled city behind him.',
    upright: ['Victory', 'Will in motion', 'Control', 'Determination'], reversed: ['Loss of direction', 'Aggression', 'Opposing forces', 'Defeat'] },
  { path: 19, numeral: 'VIII', name: 'Strength', title: 'The Daughter of the Flaming Sword, the Leader of the Lion',
    imagery: 'A woman crowned with flowers and the lemniscate gently closes a lion’s jaws.',
    upright: ['Courage', 'Gentle strength', 'Compassion', 'Mastery of passion'], reversed: ['Self-doubt', 'Weakness', 'Raw emotion', 'Lack of self-control'] },
  { path: 20, numeral: 'IX', name: 'The Hermit', title: 'The Prophet of the Eternal, the Magus of the Voice of Power',
    imagery: 'A grey-cloaked old man stands alone on a snowy peak, a lantern holding a six-pointed star raised in his hand.',
    upright: ['Solitude', 'Inner guidance', 'Contemplation', 'Wisdom sought'], reversed: ['Isolation', 'Loneliness', 'Withdrawal', 'Refusing counsel'] },
  { path: 21, numeral: 'X', name: 'The Wheel of Fortune', title: 'The Lord of the Forces of Life',
    imagery: 'A great wheel lettered TARO and YHVH turns in the clouds, a sphinx atop it, a serpent descending and Anubis rising, the four winged creatures at the corners.',
    upright: ['Cycles', 'Fortune', 'Turning points', 'Destiny'], reversed: ['Bad luck', 'Resistance to change', 'Broken cycles', 'Delay'] },
  { path: 22, numeral: 'XI', name: 'Justice', title: 'The Daughter of the Lords of Truth, the Ruler of the Balance',
    imagery: 'A crowned figure sits between two pillars with an upright sword in the right hand and scales in the left.',
    upright: ['Justice', 'Truth', 'Fairness', 'Cause and effect'], reversed: ['Injustice', 'Dishonesty', 'Unaccountability', 'Bias'] },
  { path: 23, numeral: 'XII', name: 'The Hanged Man', title: 'The Spirit of the Mighty Waters',
    imagery: 'A man hangs by one foot from a living T-shaped tree, his other leg crossed behind and a halo of light about his calm face.',
    upright: ['Surrender', 'Suspension', 'A new perspective', 'Sacrifice'], reversed: ['Stalling', 'Needless sacrifice', 'Indecision', 'Martyrdom'] },
  { path: 24, numeral: 'XIII', name: 'Death', title: 'The Child of the Great Transformers, the Lord of the Gate of Death',
    imagery: 'A skeleton in black armour rides a white horse under a banner of the white rose; a king lies fallen, and a bishop, a maiden and a child await him as the sun rises between two towers.',
    upright: ['Endings', 'Transformation', 'Transition', 'Letting go'], reversed: ['Resisting change', 'Stagnation', 'Fear of endings', 'Decay'] },
  { path: 25, numeral: 'XIV', name: 'Temperance', title: 'The Daughter of the Reconcilers, the Bringer-forth of Life',
    imagery: 'A winged angel, one foot on land and one in water, pours liquid between two cups; a path leads to a crown of light over the mountains.',
    upright: ['Balance', 'Moderation', 'Alchemy', 'Patience'], reversed: ['Excess', 'Imbalance', 'Haste', 'Discord'] },
  { path: 26, numeral: 'XV', name: 'The Devil', title: 'The Lord of the Gates of Matter, the Child of the Forces of Time',
    imagery: 'A horned, bat-winged figure squats on a black altar with an inverted torch, a naked man and woman loosely chained to it below.',
    upright: ['Bondage', 'Materialism', 'Temptation', 'Shadow'], reversed: ['Release', 'Breaking chains', 'Reclaiming power', 'Detachment'] },
  { path: 27, numeral: 'XVI', name: 'The Tower', title: 'The Lord of the Hosts of the Mighty',
    imagery: 'Lightning strikes a tall tower and throws off its crown; flames burst from its windows and two figures fall headlong.',
    upright: ['Sudden upheaval', 'Revelation', 'Collapse of illusion', 'Awakening'], reversed: ['Disaster averted', 'Fear of change', 'Delayed collapse', 'Inner upheaval'] },
  { path: 28, numeral: 'XVII', name: 'The Star', title: 'The Daughter of the Firmament, the Dweller between the Waters',
    imagery: 'A naked woman kneels by a pool beneath one great star and seven smaller, pouring water onto the land and into the pool; an ibis perches on a tree.',
    upright: ['Hope', 'Renewal', 'Serenity', 'Inspiration'], reversed: ['Despair', 'Disconnection', 'Loss of faith', 'Discouragement'] },
  { path: 29, numeral: 'XVIII', name: 'The Moon', title: 'The Ruler of Flux and Reflux, the Child of the Sons of the Mighty',
    imagery: 'A dog and a wolf howl at the moon between two towers while a crayfish crawls from a pool onto the path that winds between them.',
    upright: ['Illusion', 'Dreams', 'Intuition', 'The unconscious'], reversed: ['Confusion lifting', 'Fear released', 'Truth revealed', 'Repression'] },
  { path: 30, numeral: 'XIX', name: 'The Sun', title: 'The Lord of the Fire of the World',
    imagery: 'A naked child rides a white horse beneath a radiant sun, a red banner in hand and sunflowers over the wall behind.',
    upright: ['Joy', 'Success', 'Vitality', 'Clarity'], reversed: ['Dimmed joy', 'Delayed success', 'Overconfidence', 'Sadness'] },
  { path: 31, numeral: 'XX', name: 'Judgement', title: 'The Spirit of the Primal Fire',
    imagery: 'An angel sounds a trumpet hung with a cross-banner, and the dead rise from their coffins on the waters, arms raised.',
    upright: ['Awakening', 'Rebirth', 'Calling', 'Absolution'], reversed: ['Self-doubt', 'Ignoring the call', 'Harsh self-judgement', 'Stagnation'] },
  { path: 32, numeral: 'XXI', name: 'The World', title: 'The Great One of the Night of Time',
    imagery: 'A dancer veiled in a scarf, a wand in each hand, moves within a laurel wreath, the four living creatures at the corners.',
    upright: ['Completion', 'Wholeness', 'Fulfilment', 'Integration'], reversed: ['Incompletion', 'Shortcuts', 'Lack of closure', 'Delay'] },
];

export const trumpOfPath = (path: number) => TRUMPS.find((t) => t.path === path)!;

/** The glyphs of the planets and signs, forced to text (not emoji) presentation. */
export const ASTRO_GLYPH: Record<string, string> = {
  Mercury: '☿', Moon: '☽', Venus: '♀', Jupiter: '♃', Mars: '♂', Sun: '☉', Saturn: '♄',
  Aries: '♈', Taurus: '♉', Gemini: '♊', Cancer: '♋', Leo: '♌', Virgo: '♍', Libra: '♎',
  Scorpio: '♏', Sagittarius: '♐', Capricorn: '♑', Aquarius: '♒', Pisces: '♓',
};
for (const k of Object.keys(ASTRO_GLYPH)) ASTRO_GLYPH[k] += '\uFE0E';
