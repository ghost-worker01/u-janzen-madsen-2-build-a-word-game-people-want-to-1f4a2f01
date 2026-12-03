// WORDFORGE config: canvas, rules, letter powers, elements, monsters, bag.
export const W = 1280;
export const H = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'wordforge-best';
export const FUSE_SECONDS = 35;
export const MAX_HEARTS = 3;
export const RACK_SIZE = 7;
export const MIN_WORD = 3;
export const MONSTER_COUNT = 5;

/** Letter power: what a letter is worth when forged. */
export const LETTER_POWER = {
  A: 1, E: 1, I: 1, O: 1, U: 1,
  T: 2, N: 2, S: 2, R: 2, L: 2, D: 2, G: 2, B: 2, C: 2, M: 2, P: 2,
  F: 2, H: 2, W: 2, Y: 2,
  K: 3, V: 3, J: 4, X: 4, Q: 5, Z: 5,
};

/** Each letter belongs to one metal: FIRE (vowels + F/H), FROST (rare letters), STEEL (the rest). */
export const FIRE_LETTERS = new Set(['A', 'E', 'I', 'O', 'U', 'F', 'H']);
export const FROST_LETTERS = new Set(['Q', 'Z', 'X', 'J', 'K', 'V']);

export function elementOf(letter) {
  if (FIRE_LETTERS.has(letter)) return 'FIRE';
  if (FROST_LETTERS.has(letter)) return 'FROST';
  return 'STEEL';
}

export const ELEMENT_COLOR = {
  FIRE: '#ff7a2f',
  FROST: '#5fd4ff',
  STEEL: '#b8c4d0',
};
export const ELEMENT_GLOW = {
  FIRE: '#ffb347',
  FROST: '#bfefff',
  STEEL: '#e8eef4',
};

/** Scrabble-style letter bag (98 tiles). */
export const BAG_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

/** The five monsters of the campaign, in order. */
export const MONSTERS = [
  {
    name: 'Ember Imp', hp: 60, fear: 'FROST',
    body: '#ff6b35', dark: '#c23c12', belly: '#ffd166', horn: '#ffd166',
    shape: 'imp', blurb: 'A giggling spark that fears the cold.',
  },
  {
    name: 'Stone Golem', hp: 95, fear: 'FIRE',
    body: '#8d99ae', dark: '#5a6472', belly: '#c9d1d9', horn: '#e0e6eb',
    shape: 'golem', blurb: 'Slow rock. Fire cracks it open.',
  },
  {
    name: 'Frost Wraith', hp: 125, fear: 'FIRE',
    body: '#7fd8ff', dark: '#3d7ea6', belly: '#dff6ff', horn: '#ffffff',
    shape: 'wraith', blurb: 'A howling cold that melts before flame.',
  },
  {
    name: 'Shadow Bat', hp: 160, fear: 'STEEL',
    body: '#6c5ce7', dark: '#4433a3', belly: '#b7aefc', horn: '#d6d0ff',
    shape: 'bat', blurb: 'It dodges fire and frost — steel pins it down.',
  },
  {
    name: 'Dragon King', hp: 210, fear: 'FROST',
    body: '#e63946', dark: '#8f1d27', belly: '#ffb703', horn: '#ffe8a3',
    shape: 'dragon', blurb: 'The king of the forge fears the deepest cold.',
  },
];
